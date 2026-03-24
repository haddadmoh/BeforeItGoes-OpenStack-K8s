export interface WasteLot {
  id?: number;
  wasteType: 'ORGANIC_FOOD' | 'NON_ORGANIC' | 'OTHER';
  quantity: number;
  status?:
    | 'DECLARED'
    | 'ASSIGNED'
    | 'COLLECTION_PLANNED'
    | 'COLLECTED'
    | 'PROCESSING'
    | 'RECYCLED'
    | 'DELIVERED'
    | 'CANCELLED';
  description?: string;
  imageUrl?: string;
  rejectionReason?: string;
  expiryDate?: string;
  processedQuantity?: number;
  compostProduced?: number;
  createdAt?: string;
  vendor?: any;
  recyclePartner?: any;
}