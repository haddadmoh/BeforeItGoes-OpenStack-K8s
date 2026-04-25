import { Injectable }             from '@angular/core';
import { HttpClient, HttpParams }  from '@angular/common/http';
import { Observable }              from 'rxjs';
import { environment } from '../../../../../environments/environment';
import {
  ReservationRequestDTO,
  ReservationResponseDTO,
  ReservationPageResponseDTO,
} from '../models/reservation.model';

@Injectable({ providedIn: 'root' })
export class ReservationService {

  private readonly baseUrl = `${environment.apiBaseUrl}/reservations`;

  constructor(private http: HttpClient) {}

  // ✅ CLIENT — ses réservations paginées + search + filter
  getMyReservations(
    page:    number = 0,
    size:    number = 9,
    search?: string,
    status?: string
  ): Observable<ReservationPageResponseDTO> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (search && search.trim()) params = params.set('search', search.trim());
    if (status && status !== 'ALL') params = params.set('status', status);
    return this.http.get<ReservationPageResponseDTO>(
      `${this.baseUrl}/my-reservations`, { params }
    );
  }

  // ✅ VENDOR — réservations sur ses offres paginées + search + filter
  getVendorReservations(
    page:    number = 0,
    size:    number = 9,
    search?: string,
    status?: string
  ): Observable<ReservationPageResponseDTO> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (search && search.trim()) params = params.set('search', search.trim());
    if (status && status !== 'ALL') params = params.set('status', status);
    return this.http.get<ReservationPageResponseDTO>(
      `${this.baseUrl}/vendor-reservations`, { params }
    );
  }

  // ── Autres méthodes ──────────────────────────────────

  getReservationById(id: number): Observable<ReservationResponseDTO> {
    return this.http.get<ReservationResponseDTO>(`${this.baseUrl}/${id}`);
  }

  createReservation(dto: ReservationRequestDTO): Observable<ReservationResponseDTO> {
    return this.http.post<ReservationResponseDTO>(this.baseUrl, dto);
  }

  updateReservation(
    id: number,
    data: { quantity?: number; pickupTime?: string }
  ): Observable<ReservationResponseDTO> {
    return this.http.put<ReservationResponseDTO>(`${this.baseUrl}/${id}`, data);
  }

  deleteReservation(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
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