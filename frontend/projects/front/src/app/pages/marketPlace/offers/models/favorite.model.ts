// models/favorite.model.ts
export interface FavoriteResponseDTO {
  id: number;
  createdAt: string;
  offerId: number;
  offerTitle: string;
  offerDescription: string;
  originalPrice: number;
  discountedPrice: number;
  imageUrl: string;
  status?: string | null;
  offerStatus?: string | null;
  category: string;
  pickupStartTime: string;
  pickupEndTime: string;
  vendorId: number;
  favoriteCount: number;
}
