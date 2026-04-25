import { Injectable }   from '@angular/core';
import { HttpClient }   from '@angular/common/http';
import { Observable }   from 'rxjs';
import { environment } from '../../../../../environments/environment';
import {
  PaymentIntentResponseDTO,
  PaymentResponseDTO,
} from '../models/payment.model';

@Injectable({ providedIn: 'root' })
export class PaymentService {

  private readonly baseUrl = `${environment.apiBaseUrl}/api/payments`;

  constructor(private http: HttpClient) {}

  createPaymentIntent(reservationId: number): Observable<PaymentIntentResponseDTO> {
    return this.http.post<PaymentIntentResponseDTO>(
      `${this.baseUrl}/create-intent/${reservationId}`, {}
    );
  }

  confirmCardPaymentManually(reservationId: number): Observable<PaymentResponseDTO> {
    return this.http.put<PaymentResponseDTO>(
      `${this.baseUrl}/confirm-card/${reservationId}`, {}
    );
  }

  createCashPayment(reservationId: number): Observable<PaymentResponseDTO> {
    return this.http.post<PaymentResponseDTO>(
      `${this.baseUrl}/cash/${reservationId}`, {}
    );
  }

  getPaymentByReservation(reservationId: number): Observable<PaymentResponseDTO> {
    return this.http.get<PaymentResponseDTO>(
      `${this.baseUrl}/reservation/${reservationId}`
    );
  }

  // ✅ Envoyer le reçu PDF par email via le backend
  sendReceiptEmail(reservationId: number, pdfBlob: Blob): Observable<string> {
    const formData = new FormData();
    formData.append('pdf', pdfBlob, `receipt-${reservationId}.pdf`);

    return this.http.post(
      `${this.baseUrl}/send-receipt/${reservationId}`,
      formData,
      { responseType: 'text' }
    );
  }
}