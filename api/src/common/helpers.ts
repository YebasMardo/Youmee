import type { ValueTransformer } from 'typeorm';
import { z } from 'zod';

/** numeric columns come back from pg as strings; expose them as numbers. */
export const decimal: ValueTransformer = {
  to: (v?: number | null) => v,
  from: (v?: string | null) => (v == null ? null : Number(v)),
};

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const paginationShape = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
};

export const paginated = <T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
) => ({ data, total, page, limit });

/** ISO 8601 string with offset -> Date. */
export const isoDate = z.iso
  .datetime({ offset: true })
  .transform((v) => new Date(v));
