export interface ReservationRequestDTO {
  offerId: number;
  quantity: number;
  pickupTime: string;
  paymentMethod?: 'CARD' | 'CASH';
}

export interface ReservationResponseDTO {
  id: number;
  quantity: number;
  totalPrice: number;
  reservationDate: string;
  pickupTime: string;
  status: string;
  userId: number;
  userName: string;
  offerId: number;
  offerTitle: string;
  offerDiscountedPrice: number;
  offerPickupStartTime: string;
  offerPickupEndTime: string;
  paymentStatus?: 'PENDING' | 'PAID' | 'FAILED' | null;
  paymentMethod?: 'CASH' | 'CARD' | null;
  createdAt: string;
  updatedAt: string;
}

// ✅ Réponse paginée du backend
export interface ReservationPageResponseDTO {
  content: ReservationResponseDTO[];
  currentPage: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  isFirst: boolean;
  isLast: boolean;
}
