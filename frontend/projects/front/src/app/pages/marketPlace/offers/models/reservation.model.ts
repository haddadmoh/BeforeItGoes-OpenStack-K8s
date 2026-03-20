export interface ReservationRequestDTO {
  offerId: number;
  quantity: number;
  pickupTime: string; // ISO 8601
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
  createdAt: string;
  updatedAt: string;
  offerPickupStartTime: string;
  offerPickupEndTime: string;
}
