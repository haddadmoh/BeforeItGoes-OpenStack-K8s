export interface RecyclingRecord {
  id?: number;
  inputQuantity: number;
  outputQuantity?: number;
  processType?: string;
  processedAt?: string;
  wasteLot?: any;
}