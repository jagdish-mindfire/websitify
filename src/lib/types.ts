export interface Review {
  author?: string;
  rating?: number;
  text?: string;
}

export interface BusinessData {
  name: string;
  category?: string;
  description?: string;
  rating?: number;
  reviewCount?: number;
  address?: string;
  phone?: string;
  website?: string;
  hours?: string[];
  priceLevel?: string;
  photos?: string[];
  reviews?: Review[];
  /** True when the data came from the built-in sample rather than a live scrape. */
  isSample?: boolean;
}

export interface GenerateResult {
  slug: string;
  businessName: string;
  business: BusinessData;
  model: string;
}
