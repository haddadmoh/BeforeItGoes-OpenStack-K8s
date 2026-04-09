export interface ReviewRequestDTO {
  offerId: number;
  rating:  number;
  comment: string;
}

export interface ReviewUpdateDTO {
  rating:  number;
  comment: string;
}

export interface ReviewResponseDTO {
  id:         number;
  rating:     number;
  comment:    string;
  createdAt:  string;
  updatedAt?: string;   // ✅ optionnel — null si jamais modifiée
  userId:     number;
  userName:   string;
  offerId:    number;
}

export interface RatingSummaryDTO {
  offerId:       number;
  averageRating: number;
  totalReviews:  number;
}