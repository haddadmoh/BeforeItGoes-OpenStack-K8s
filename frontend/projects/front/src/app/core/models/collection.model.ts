export interface CollectionModel {
  id?: number;
  collectedAt?: string;
  status?: 'PLANNED' | 'IN_PROGRESS' | 'DONE' | 'FAILED' | 'CANCELLED';
  wasteLot?: any;
  recyclePartner?: any;
}