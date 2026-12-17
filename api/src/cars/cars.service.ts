import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { paginated, slugify } from '../common/helpers';
import { HOLDS_CAR_RAW } from '../reservations/entities/reservation.entity';
import { Reservation } from '../reservations/entities/reservation.entity';
import { CarImagesService } from './car-images.service';
import { CreateCarDto, ListCarsDto, UpdateCarDto } from './dto/car.dto';
import { Car } from './entities/car.entity';

@Injectable()
export class CarsService {
  private readonly logger = new Logger(CarsService.name);

  constructor(
    @InjectRepository(Car) private readonly repo: Repository<Car>,
    @InjectRepository(Reservation)
    private readonly reservations: Repository<Reservation>,
    private readonly images: CarImagesService,
  ) {}

  async list(f: ListCarsDto, opts: { includeInactive: boolean }) {
    // No image join here: joined rows would be counted and paged as if they were cars.
    const qb = this.repo.createQueryBuilder('c');
    if (!opts.includeInactive) qb.andWhere('c.isActive = true');
    if (f.category) qb.andWhere('c.category = :cat', { cat: f.category });
    if (f.minPrice !== undefined)
      qb.andWhere('c.pricePerDay >= :min', { min: f.minPrice });
    if (f.maxPrice !== undefined)
      qb.andWhere('c.pricePerDay <= :max', { max: f.maxPrice });
    if (f.transmission)
      qb.andWhere('c.transmission ILIKE :tr', { tr: f.transmission });
    if (f.fuelType) qb.andWhere('c.fuelType ILIKE :fuel', { fuel: f.fuelType });
    if (f.q)
      qb.andWhere("(c.make || ' ' || c.model) ILIKE :q", { q: `%${f.q}%` });
    if (f.withDriver) qb.andWhere('c.pricePerDayWithDriver IS NOT NULL');
    if (f.availableFrom && f.availableTo)
      qb.andWhere(
        `NOT EXISTS (SELECT 1 FROM reservations r WHERE r.car_id = c.id
           AND ${HOLDS_CAR_RAW} AND r.start_at < :to AND r.end_at > :from)`,
        {
          from: f.availableFrom,
          to: f.availableTo,
        },
      );
    if (f.sort === 'price_asc') qb.orderBy('c.pricePerDay', 'ASC');
    else if (f.sort === 'price_desc') qb.orderBy('c.pricePerDay', 'DESC');
    else qb.orderBy('c.createdAt', 'DESC');
    qb.addOrderBy('c.id', 'DESC'); // stable order between pages
    const [cars, total] = await qb
      .skip((f.page - 1) * f.limit)
      .take(f.limit)
      .getManyAndCount();
    const rows = await this.withImages(cars);
    return paginated(
      rows.map((c) => this.images.view(c)),
      total,
      f.page,
      f.limit,
    );
  }

  /** Loads the images of one page of cars, keeping the cars' order. */
  private async withImages(cars: Car[]): Promise<Car[]> {
    if (!cars.length) return cars;
    const full = await this.repo.find({
      where: { id: In(cars.map((c) => c.id)) },
      relations: { images: true },
      order: { images: { position: 'ASC' } },
    });
    const byId = new Map(full.map((c) => [c.id, c]));
    return cars.map((c) => byId.get(c.id) ?? c);
  }

  async findBySlug(slug: string) {
    const car = await this.repo.findOne({
      where: { slug, isActive: true },
      relations: { images: true },
      order: { images: { position: 'ASC' } },
    });
    if (!car) throw new NotFoundException('Car not found.');
    return this.images.view(car);
  }

  async findById(id: number) {
    const car = await this.repo.findOne({
      where: { id },
      relations: { images: true },
      order: { images: { position: 'ASC' } },
    });
    if (!car) throw new NotFoundException(`Car ${id} not found.`);
    return this.images.view(car);
  }

  async create(dto: CreateCarDto) {
    const car = await this.repo.save(
      this.repo.create({
        ...dto,
        description: dto.description ?? null,
        pricePerDayWithDriver: dto.pricePerDayWithDriver ?? null,
        mileage: dto.mileage ?? null,
        slug: await this.uniqueSlug(`${dto.make} ${dto.model} ${dto.year}`),
      }),
    );
    this.logger.log(`Car created: #${car.id} ${car.make} ${car.model}`);
    return this.findById(car.id);
  }

  /** The slug is kept on update so public URLs stay stable. */
  async update(id: number, dto: UpdateCarDto) {
    const car = await this.repo.findOneBy({ id });
    if (!car) throw new NotFoundException(`Car ${id} not found.`);
    await this.repo.save(Object.assign(car, dto));
    return this.findById(id);
  }

  /** A car with reservation history is deactivated, never deleted. */
  async remove(id: number) {
    const car = await this.repo.findOneBy({ id });
    if (!car) throw new NotFoundException(`Car ${id} not found.`);
    if (await this.reservations.existsBy({ carId: id }))
      throw new ConflictException(
        'This car has reservations: deactivate it (isActive: false) instead of deleting it.',
      );
    await this.repo.delete(id); // car_images rows cascade
    await this.images.removeFolder(id);
    this.logger.log(`Car deleted: #${id}`);
  }

  private async uniqueSlug(base: string) {
    const root = slugify(base) || 'car';
    let slug = root;
    for (let n = 2; await this.repo.existsBy({ slug }); n++)
      slug = `${root}-${n}`;
    return slug;
  }
}
