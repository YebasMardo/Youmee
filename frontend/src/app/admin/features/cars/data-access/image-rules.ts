import { MAX_CAR_IMAGES } from '@shared/models/car.model';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp|avif)$/i; // some systems leave file.type empty for AVIF
const MAX_BYTES = 5 * 1024 * 1024; // same limit as the API

/** Client-side pre-check (the API validates again): type, size and remaining room. */
export function pickValidImages(
  files: File[],
  room: number,
): { accepted: File[]; errors: string[] } {
  const errors: string[] = [];
  const valid = files.filter(
    (f) =>
      (ALLOWED_TYPES.includes(f.type) || (!f.type && ALLOWED_EXTENSIONS.test(f.name))) &&
      f.size <= MAX_BYTES,
  );
  if (valid.length < files.length)
    errors.push('Seuls les JPG, PNG, WebP et AVIF de 5 Mo maximum sont acceptés.');
  const free = Math.max(room, 0);
  if (valid.length > free)
    errors.push(`Maximum ${MAX_CAR_IMAGES} images par voiture (${free} place(s) restante(s)).`);
  return { accepted: valid.slice(0, free), errors };
}
