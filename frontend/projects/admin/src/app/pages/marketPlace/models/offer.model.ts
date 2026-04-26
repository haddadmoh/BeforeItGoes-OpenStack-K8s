export type OfferStatus = 'ACTIVE' | 'SOLD_OUT' | 'EXPIRED' | 'ARCHIVED';

export interface Offer {
  id: number;
  title: string;
  description: string;
  originalPrice: number;
  discountedPrice: number;
  quantityAvailable: number;
  status: OfferStatus;
  category: string;
  pickupStartTime: string;
  pickupEndTime: string;
  imageUrl?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface OfferFilters {
  search?: string;
  status?: OfferStatus | '';
  page?: number;
  size?: number;
}

export interface OfferFormValue {
  title: string;
  description: string;
  originalPrice: number;
  discountedPrice: number;
  quantityAvailable: number;
  category: string;
  pickupStartTime: string;
  pickupEndTime: string;
}

export interface OfferQueryResponse {
  content: Offer[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
