import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface DeliveryResponseDTO {
  id: number;
  reservationId: number;
  livreurId: number;
  livreurName: string;
  livreurLat: number | null;
  livreurLng: number | null;
  /** Destination de la livraison (choisie par le client sur la carte) */
  clientLat: number;
  clientLng: number;
  status: 'ASSIGNED' | 'PENDING' | 'ON_THE_WAY_TO_VENDOR' | 'ARRIVED_AT_VENDOR' | 'PICKED_UP' | 'ON_THE_WAY_TO_CLIENT' | 'DELIVERED' | 'FAILED' | 'CANCELLED';
  distanceKm: number | null;
  estimatedDeliveryTime: string | null;
  actualDeliveryTime: string | null;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class DeliveryService {
  private readonly baseUrl = `${environment.apiBaseUrl}/deliveries`;

  constructor(private http: HttpClient) {}

  getById(deliveryId: number): Observable<DeliveryResponseDTO> {
    return this.http.get<DeliveryResponseDTO>(`${this.baseUrl}/${deliveryId}`);
  }

  assignAutomatically(reservationId: number): Observable<DeliveryResponseDTO> {
    return this.http.post<DeliveryResponseDTO>(`${this.baseUrl}/${reservationId}/assign`, {});
  }

  getByReservation(reservationId: number): Observable<DeliveryResponseDTO> {
    return this.http.get<DeliveryResponseDTO>(`${this.baseUrl}/reservation/${reservationId}`);
  }
}
