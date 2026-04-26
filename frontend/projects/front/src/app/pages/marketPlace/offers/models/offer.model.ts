export interface OfferRequestDTO {
  title: string;
  description: string;
  originalPrice: number;
  discountedPrice: number;
  quantityAvailable: number;
  pickupStartTime: string;
  pickupEndTime: string;
  category: string;
}

export interface OfferItemResponseDTO {
  id: number;
  name: string;
  quantity: number;
}

export interface OfferResponseDTO {
  id: number;
  title: string;
  description: string;
  originalPrice: number;
  discountedPrice: number;
  quantityAvailable: number;
  imageUrl: string;
  pickupStartTime: string;
  pickupEndTime: string;
  category: string;
  status: string;
  vendorId: number;
  createdAt: string;
  vendorName?: string;
  vendorBadge?: string | null;
  vendorBadges?: string[];
  items?: OfferItemResponseDTO[];
}

export interface OfferPageResponseDTO {
  content: OfferResponseDTO[];
  currentPage: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  isFirst: boolean;
  isLast: boolean;
}

export const OFFER_CATEGORIES = [
  { value: 'BAKERY', label: '🥖 Bakery' },
  { value: 'PASTRY', label: '🥐 Pastry' },
  { value: 'RESTAURANT', label: '🍽️ Restaurant' },
  { value: 'SUPERMARKET', label: '🛒 Supermarket' },
  { value: 'FRUITS_VEGETABLES', label: '🥦 Fruits & Vegetables' },
];

