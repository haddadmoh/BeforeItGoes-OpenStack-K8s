export type ReclamationType =
  | 'PANIER_NON_CONFORME'
  | 'COMMERCE_ABSENT'
  | 'FRAUDE'
  | 'AUTRE';

export type ReclamationPriority = 'BASSE' | 'MOYENNE' | 'HAUTE';

export interface CreateReclamationDto {
  sujet: string;
  description: string;
  type: ReclamationType;
  priority: ReclamationPriority;
  anonymous: boolean;
}

export interface ReclamationDto {
  id: number;
  sujet: string;
  description: string;
  type: string;
  status: string;
  priority: ReclamationPriority;
  anonymous: boolean; 
  adminResponse: string | null;
  createdAt: string;
  offer: { id: number; title: string } | null;
  client: { id: number; fullName: string } | null;
}

export interface ReclamationHistoryDto {
  id: number;
  oldStatus: string;
  newStatus: string;
  changedBy: string;
  changedAt: string;
  note: string | null;
}

export interface ReclamationMessageDto {
  id: number;
  reclamationId: number;
  content: string;
  senderEmail: string;
  senderFullName: string;
  senderRole: string;
  sentAt: string;
}

export interface SendMessageDto {
  content: string;
  senderId: number;
}
export interface PredictionDto {
  minDays: number;
  maxDays: number;
  confidence: number;
  basedOn: number;
  label: string;
}