export const CAR_CATEGORIES = ['CITADINES', 'BERLINES', 'SUV', 'VANS', 'MINIBUS'] as const;
export type CarCategory = (typeof CAR_CATEGORIES)[number];

export const CAR_CATEGORY_LABELS: Record<CarCategory, string> = {
  CITADINES: 'Citadines',
  BERLINES: 'Berlines',
  SUV: 'SUV',
  VANS: 'Vans',
  MINIBUS: 'Minibus',
};

export interface CarImage {
  id: number;
  url: string; // relative to the API origin, see fileUrl()
  isPrimary: boolean;
  position: number;
}

export interface Car {
  id: number;
  make: string;
  model: string;
  slug: string;
  category: CarCategory;
  description: string | null;
  pricePerDay: number;
  pricePerHour: number;
  pricePerDayWithDriver: number | null; // null = no driver offered
  transmission: string;
  fuelType: string;
  mileage: number | null;
  year: number;
  isActive: boolean;
  images: CarImage[];
  createdAt: string;
  updatedAt: string;
}

/** What the admin form sends (the server generates the rest). */
export type CarPayload = Omit<Car, 'id' | 'slug' | 'images' | 'createdAt' | 'updatedAt'>;

export const MAX_CAR_IMAGES = 10;
