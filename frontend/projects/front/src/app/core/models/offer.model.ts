export interface OfferDto {
  id: number;
  title: string;
  description: string | null;
  originalPrice: number;
  discountedPrice: number;
  quantityAvailable: number;
  imageUrl: string | null;
  pickupStartTime: string | null;
  pickupEndTime: string | null;
  category: string;
  status: string;
  createdAt: string | null;
  vendor: {
    id: number;
    fullName: string;
  };
}

export interface OfferPageDto {
  content: OfferDto[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}