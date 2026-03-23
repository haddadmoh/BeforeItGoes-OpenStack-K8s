export interface PaymentIntentResponseDTO {
  clientSecret:    string;
  paymentIntentId: string;
  amount:          number;
  currency:        string;
  reservationId:   number;
}

export interface PaymentResponseDTO {
  id:                    number;
  reservationId:         number;
  amount:                number;
  paymentMethod:         'CASH' | 'CARD';
  paymentStatus:         'PENDING' | 'PAID' | 'FAILED';
  stripePaymentIntentId: string | null;
  paymentDate:           string | null;
  createdAt:             string;
}