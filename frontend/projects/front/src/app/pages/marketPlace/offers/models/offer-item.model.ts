export interface OfferItemRequestDTO {
  name:     string;
  quantity: number;
}

export interface OfferItemResponseDTO {
  id:       number;
  name:     string;
  quantity: number;
  offerId:  number;
}