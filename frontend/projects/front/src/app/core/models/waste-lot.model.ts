export interface WasteLot {
  id?: number;
  wasteType: 'ORGANIC_FOOD' | 'NON_ORGANIC' | 'OTHER';
  quantity: number;
  status?:
    | 'DECLARED'
    | 'COLLECTION_PLANNED'
    | 'COLLECTED'
    | 'SORTED'
    | 'ESTIMATED'
    | 'PROCESSING'
    | 'RECYCLED'
    | 'DELIVERED'
    | 'CANCELLED';

  description?: string;
  rejectionReason?: string;
  createdAt?: string;

  // existing treatment/output fields
  processedQuantity?: number;
  compostProduced?: number;

  // ✅ collection fields
  collectedQuantity?: number;
  collectionNotes?: string;
  collectionDate?: string;

  // ✅ sorting fields
  contaminationRate?: number;
  moistureLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
  sortingNotes?: string;

  // ✅ estimation fields
  estimatedProcessableQuantity?: number;
  estimatedRejectedQuantity?: number;
  estimatedOutputQuantity?: number;
  estimatedDurationDays?: number;
  estimatedCo2SavedKg?: number;

  recommendedTreatment?: TreatmentType;
  recommendationReason?: string;

  weatherAdjustedFactor?: number;
  averageTemperature?: number;
  averageHumidity?: number;
  precipitationMm?: number;

  // optional runtime fields
  treatmentType?: string;
  processingNotes?: string;
  treatmentStartedAt?: string;
  treatmentCompletedAt?: string;
  deliveredAt?: string;
  deliveryDestination?: string;

  vendor?: {
    id?: number;
    fullName?: string;
    email?: string;
  };

  recyclePartner?: {
    id?: number;
    fullName?: string;
    email?: string;
  };
}

export interface CollectionConfirmationRequest {
  collectedQuantity: number;
  collectionNotes?: string;
}

export type MoistureLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface WasteSortingRequest {
  contaminationRate: number;
  moistureLevel: MoistureLevel;
  sortingNotes?: string;
}

export type TreatmentType =
  | 'COMPOSTING'
  | 'SECONDARY_RECYCLING'
  | 'PARTIAL_REJECTION';

export interface TreatmentEstimateResponse {
  processableQuantity: number;
  estimatedRejectedQuantity: number;
  estimatedOutputQuantity: number;
  estimatedDurationDays: number;
  estimatedCo2SavedKg: number;
  recommendedTreatment: TreatmentType;
  recommendationReason: string;
  weatherAdjustedFactor: number;
  averageTemperature: number;
  averageHumidity: number;
  precipitationMm: number;
}

export interface StartTreatmentRequest {
  treatmentType: string;
  processingNotes: string;
}

export interface CompleteTreatmentRequest {
  processedQuantity: number;
  actualOutputQuantity: number;
  processingNotes?: string;
}

export interface DeliverWasteLotRequest {
  deliveryDestination: string;
}

export interface WasteLotReport {
  wasteLotId: number;
  wasteType: string;
  inputQuantity: number | null;
  outputQuantity: number | null;
  compostProduced: number | null;
  processType: string | null;
  finalStatus: string | null;

  vendorName: string | null;
  vendorEmail: string | null;
  partnerName: string | null;
  partnerEmail: string | null;

  declaredAt: string | null;
  processedAt: string | null;
  deliveredAt: string | null;

  declaredQuantity: number | null;
  collectedQuantity: number | null;
  contaminationRate: number | null;

  estimatedProcessableQuantity: number | null;
  estimatedRejectedQuantity: number | null;
  estimatedOutputQuantity: number | null;
  estimatedDurationDays: number | null;
  estimatedCo2SavedKg: number | null;

  recommendedTreatment: string | null;
  recommendationReason: string | null;

  actualTreatmentType: string | null;
  actualProcessedQuantity: number | null;
  actualOutputQuantity: number | null;

  weatherAdjustedFactor: number | null;
  averageTemperature: number | null;
  averageHumidity: number | null;
  precipitationMm: number | null;

  deliveryDestination: string | null;
}