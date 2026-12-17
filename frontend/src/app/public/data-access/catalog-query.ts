import { CAR_CATEGORIES } from '@shared/models/car.model';
import { CatalogQuery, CatalogSort } from './public-cars.api';

const SORTS: CatalogSort[] = ['newest', 'price_asc', 'price_desc'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const CATALOG_PAGE_SIZE = 9;

/** A non-negative number from the URL, or undefined. */
const amount = (v?: string): number | undefined => {
  const n = Number(v);
  return v && Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** The raw ?query params of /cars. */
export interface CatalogUrlParams {
  q?: string;
  category?: string;
  withDriver?: string;
  availableFrom?: string;
  availableTo?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
  page?: string;
}

/** The URL is user input: keep only what the API will accept, never forward the rest. */
export function parseCatalogQuery(raw: CatalogUrlParams): CatalogQuery {
  const bothDates = DATE.test(raw.availableFrom ?? '') && DATE.test(raw.availableTo ?? '');
  const range =
    bothDates && raw.availableTo! >= raw.availableFrom!
      ? { availableFrom: raw.availableFrom, availableTo: raw.availableTo }
      : {};
  return {
    q: raw.q?.trim().slice(0, 100) || undefined,
    category: CAR_CATEGORIES.find((c) => c === raw.category),
    withDriver: raw.withDriver === 'true' || undefined,
    ...range,
    minPrice: amount(raw.minPrice),
    maxPrice: amount(raw.maxPrice),
    sort: SORTS.find((s) => s === raw.sort) ?? 'newest',
    page: Math.max(1, Math.floor(Number(raw.page)) || 1),
    limit: CATALOG_PAGE_SIZE,
  };
}
