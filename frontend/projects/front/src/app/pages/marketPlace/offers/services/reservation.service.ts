import { Injectable }  from '@angular/core';
import { HttpClient }  from '@angular/common/http';
import { Observable }  from 'rxjs';
import { ReservationRequestDTO, ReservationResponseDTO } from '../models/reservation.model';

@Injectable({ providedIn: 'root' })
export class ReservationService {

  private readonly baseUrl = 'http://localhost:8089/backend/reservations';

  constructor(private http: HttpClient) {}

  // ── Role-based read ──────────────────────────────────
  getMyReservations(): Observable<ReservationResponseDTO[]> {
    return this.http.get<ReservationResponseDTO[]>(`${this.baseUrl}/my-reservations`);
  }

  getVendorReservations(): Observable<ReservationResponseDTO[]> {
    return this.http.get<ReservationResponseDTO[]>(`${this.baseUrl}/vendor-reservations`);
  }

  getReservationById(id: number): Observable<ReservationResponseDTO> {
    return this.http.get<ReservationResponseDTO>(`${this.baseUrl}/${id}`);
  }

  // ✅ CLIENT — update quantity + pickupTime
  updateReservation(id: number, data: { quantity?: number; pickupTime?: string }): Observable<ReservationResponseDTO> {
    return this.http.put<ReservationResponseDTO>(`${this.baseUrl}/${id}`, data);
  }

  // ✅ CLIENT — delete
  deleteReservation(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  // ── Workflow actions ─────────────────────────────────
  createReservation(dto: ReservationRequestDTO): Observable<ReservationResponseDTO> {
    return this.http.post<ReservationResponseDTO>(this.baseUrl, dto);
  }

  confirmReservation(id: number): Observable<ReservationResponseDTO> {
    return this.http.put<ReservationResponseDTO>(`${this.baseUrl}/${id}/confirm`, {});
  }

  cancelReservation(id: number): Observable<ReservationResponseDTO> {
    return this.http.put<ReservationResponseDTO>(`${this.baseUrl}/${id}/cancel`, {});
  }

  collectReservation(id: number): Observable<ReservationResponseDTO> {
    return this.http.put<ReservationResponseDTO>(`${this.baseUrl}/${id}/collect`, {});
  }
}