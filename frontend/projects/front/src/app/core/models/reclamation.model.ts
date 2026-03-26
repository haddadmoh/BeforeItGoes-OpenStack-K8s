export type ReclamationType =
  | 'PANIER_NON_CONFORME'
  | 'COMMERCE_ABSENT'
  | 'FRAUDE'
  | 'AUTRE';

export interface CreateReclamationDto {
  sujet: string;
  description: string;
  type: ReclamationType;
}

export interface ReclamationDto {
  id: number;
  sujet: string;
  description: string;
  type: string;
  status: string;
  adminResponse: string | null;
  createdAt: string;
  offer: { id: number; title: string } | null;
  client: { id: number; fullName: string } | null;
}