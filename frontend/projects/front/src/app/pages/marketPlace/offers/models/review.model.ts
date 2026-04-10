export interface ReviewRequestDTO {
  offerId: number;
  rating:  number;
  comment: string;
}

export interface ReviewUpdateDTO {
  rating:  number;
  comment: string;
}

export interface ReactionRequestDTO {
  type: 'LIKE' | 'DISLIKE';
}

export interface ReviewResponseDTO {
  id:          number;
  rating:      number;
  comment:     string;
  createdAt:   string;
  updatedAt?:  string;
  userId:      number;
  userName:    string;
  offerId:     number;
  likes:       number;       // ✅
  dislikes:    number;       // ✅
  myReaction?: 'LIKE' | 'DISLIKE' | null; // ✅ réaction de l'user connecté
}

export interface RatingSummaryDTO {
  offerId:       number;
  averageRating: number;
  totalReviews:  number;
}

export interface ReactionCountsDTO {
  reviewId: number;
  likes:    number;
  dislikes: number;
}