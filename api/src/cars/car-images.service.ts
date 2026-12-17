import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Repository } from 'typeorm';
import { CarImage } from './entities/car-image.entity';
import { Car } from './entities/car.entity';

export const MAX_IMAGES_PER_CAR = 10;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** The declared mimetype is client-controlled: we trust the file's first bytes. */
const detectType = (b: Buffer): 'jpg' | 'png' | 'webp' | 'avif' | null => {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)
    return 'jpg';
  if (
    b.length >= 8 &&
    b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
  )
    return 'png';
  if (
    b.length >= 12 &&
    b.subarray(0, 4).toString('ascii') === 'RIFF' &&
    b.subarray(8, 12).toString('ascii') === 'WEBP'
  )
    return 'webp';
  // AVIF is an ISO-BMFF file: "ftyp" box at byte 4, then the brand ("avif" / "avis") and the
  // compatible brands. Other ftyp files (HEIC, MP4...) are not accepted.
  if (b.length >= 12 && b.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brands = b.subarray(8, Math.min(b.length, 64)).toString('ascii');
    if (brands.includes('avif') || brands.includes('avis')) return 'avif';
  }
  return null;
};

const imageView = (carId: number, i: CarImage) => ({
  id: i.id,
  url: `/uploads/cars/${carId}/${i.filename}`,
  isPrimary: i.isPrimary,
  position: i.position,
});

@Injectable()
export class CarImagesService {
  private readonly root: string;

  constructor(
    @InjectRepository(CarImage) private readonly repo: Repository<CarImage>,
    @InjectRepository(Car) private readonly cars: Repository<Car>,
    config: ConfigService,
  ) {
    this.root = resolve(process.cwd(), config.getOrThrow<string>('UPLOAD_DIR'));
  }

  /** Absolute folder served at /uploads (see main.ts). */
  get uploadRoot() {
    return this.root;
  }

  /** Public view of a car: images get a ready-to-use relative URL. */
  view(car: Car) {
    const images = [...(car.images ?? [])]
      .sort((a, b) => a.position - b.position || a.id - b.id)
      .map((i) => imageView(car.id, i));
    return { ...car, images };
  }

  async add(carId: number, files: Express.Multer.File[] | undefined) {
    if (!files?.length) throw new BadRequestException('No file received.');
    if (!(await this.cars.existsBy({ id: carId })))
      throw new NotFoundException(`Car ${carId} not found.`);
    const existing = await this.repo.find({ where: { carId } });
    if (existing.length + files.length > MAX_IMAGES_PER_CAR)
      throw new BadRequestException(
        `A car can have at most ${MAX_IMAGES_PER_CAR} images (it has ${existing.length}).`,
      );
    // validate everything before writing anything
    const typed = files.map((file) => {
      const ext = detectType(file.buffer);
      if (!ext)
        throw new BadRequestException(
          `"${file.originalname}" is not a valid jpeg, png, webp or avif image.`,
        );
      return { file, ext };
    });
    const dir = join(this.root, 'cars', String(carId));
    await mkdir(dir, { recursive: true });
    let position = existing.reduce((m, i) => Math.max(m, i.position), -1) + 1;
    let needsPrimary = !existing.some((i) => i.isPrimary);
    const rows: CarImage[] = [];
    for (const { file, ext } of typed) {
      const filename = `${randomUUID()}.${ext}`;
      await writeFile(join(dir, filename), file.buffer);
      rows.push(
        this.repo.create({
          carId,
          filename,
          position: position++,
          isPrimary: needsPrimary,
        }),
      );
      needsPrimary = false;
    }
    try {
      await this.repo.save(rows);
    } catch (e) {
      // do not leave orphan files behind
      await Promise.all(
        rows.map((r) => rm(join(dir, r.filename), { force: true })),
      );
      throw e;
    }
    return this.listFor(carId);
  }

  async remove(carId: number, imageId: number) {
    const image = await this.repo.findOneBy({ id: imageId, carId });
    if (!image) throw new NotFoundException('Image not found.');
    await this.repo.delete(image.id);
    await rm(join(this.root, 'cars', String(carId), image.filename), {
      force: true,
    });
    if (image.isPrimary) {
      const next = await this.repo.findOne({
        where: { carId },
        order: { position: 'ASC', id: 'ASC' },
      });
      if (next) await this.repo.update(next.id, { isPrimary: true });
    }
    return this.listFor(carId);
  }

  async setPrimary(carId: number, imageId: number) {
    if (!(await this.repo.existsBy({ id: imageId, carId })))
      throw new NotFoundException('Image not found.');
    await this.repo.update({ carId }, { isPrimary: false });
    await this.repo.update(imageId, { isPrimary: true });
    return this.listFor(carId);
  }

  /** `imageIds` must list every image of the car, in the wanted order. */
  async reorder(carId: number, imageIds: number[]) {
    const current = await this.repo.find({ where: { carId } });
    const ids = new Set(imageIds);
    if (
      ids.size !== imageIds.length ||
      ids.size !== current.length ||
      !current.every((i) => ids.has(i.id))
    )
      throw new BadRequestException(
        'imageIds must list each image of the car exactly once.',
      );
    await Promise.all(
      imageIds.map((id, position) => this.repo.update(id, { position })),
    );
    return this.listFor(carId);
  }

  removeFolder(carId: number) {
    return rm(join(this.root, 'cars', String(carId)), {
      recursive: true,
      force: true,
    });
  }

  private async listFor(carId: number) {
    const rows = await this.repo.find({
      where: { carId },
      order: { position: 'ASC', id: 'ASC' },
    });
    return rows.map((i) => imageView(carId, i));
  }
}
