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

const SESSION_KEY = 'beforeitgoes_pending_reservation';

/**
 * Stores pending reservation data across the booking flow.
 *
 * Uses sessionStorage as the source of truth so data survives:
 *  - Angular component reuse (same instance, new ngOnInit)
 *  - Page refreshes within the same tab
 *  - Navigation between /payment and /payment/:id routes
 *
 * Data is cleared explicitly after a successful payment or cancellation.
 */
@Injectable({ providedIn: 'root' })
export class ReservationTempService {

  // ── Write ─────────────────────────────────────────────

  set(data: PendingReservationData): void {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
  }

  // ── Read ──────────────────────────────────────────────

  get(): PendingReservationData | null {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PendingReservationData;
    } catch {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
  }

  // ── Clear ─────────────────────────────────────────────

  clear(): void {
    sessionStorage.removeItem(SESSION_KEY);
  }

  // ── Guards ────────────────────────────────────────────

  hasData(): boolean {
    return this.get() !== null;
  }

  toReservationRequest(): ReservationRequestDTO | null {
    const data = this.get();
    if (!data) return null;
    return {
      offerId:    data.offerId,
      quantity:   data.quantity,
      pickupTime: data.pickupTime,
      destLat:    data.destLat ?? null,
      destLng:    data.destLng ?? null,
    };
  }
}
