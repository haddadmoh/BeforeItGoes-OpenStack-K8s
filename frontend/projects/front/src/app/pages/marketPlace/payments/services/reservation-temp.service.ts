import { Injectable }    from '@angular/core';
import { ReservationRequestDTO } from '../../offers/models/reservation.model';

export interface PendingReservationData {
  offerId:      number;
  quantity:     number;
  pickupTime:   string;
  offerTitle:   string;
  totalPrice:   number;
  imageUrl?:    string;
  destLat?:     number | null;
  destLng?:     number | null;
}

@Injectable({ providedIn: 'root' })
export class ReservationTempService {

  private data: PendingReservationData | null = null;

  set(data: PendingReservationData): void {
    this.data = data;
  }

  get(): PendingReservationData | null {
    return this.data;
  }

  clear(): void {
    this.data = null;
  }

  hasData(): boolean {
    return this.data !== null;
  }

  toReservationRequest(): ReservationRequestDTO | null {
    if (!this.data) return null;
    return {
      offerId:    this.data.offerId,
      quantity:   this.data.quantity,
      pickupTime: this.data.pickupTime,
      destLat:    this.data.destLat ?? null,
      destLng:    this.data.destLng ?? null,
    };
  }
}