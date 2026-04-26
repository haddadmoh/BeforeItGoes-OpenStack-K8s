import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';

import { ReservationTempService } from '../services/reservation-temp.service';

/**
 * Guards both /payment and /payment/:id routes.
 *
 * Two legitimate entry points exist:
 *
 *  A) New booking flow  — user came from the reservation dialog.
 *     sessionStorage contains pending reservation data (offerId present).
 *     The :id param is irrelevant and ignored.
 *
 *  B) Existing reservation — user clicked "Pay" from the reservations list.
 *     No sessionStorage data. Route param :id must be a positive integer.
 *
 * Any other combination (direct URL, stale bookmark, manual navigation,
 * page refresh on /payment with no session data) is blocked and redirected
 * to /offers so the invalid state never reaches the component or the backend.
 *
 * Note: this guard validates the *shape* of the entry point only.
 * It does NOT call the backend — that happens inside the component.
 * A valid-looking ID that doesn't exist in the DB is handled by the
 * component's loadExistingReservation() 404 handler.
 */
export const paymentGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const reservationTempService = inject(ReservationTempService);
  const router                 = inject(Router);

  const tempData = reservationTempService.get();
  const idParam  = route.paramMap.get('id');

  // ── Allow: fresh booking flow ─────────────────────────────────────────────
  if (tempData?.offerId) {
    return true;
  }

  // ── Allow: existing reservation with a valid numeric ID ───────────────────
  if (idParam) {
    const parsedId = Number(idParam);
    if (Number.isFinite(parsedId) && parsedId > 0) {
      return true;
    }
  }

  // ── Block: no valid entry point ───────────────────────────────────────────
  console.warn(
    '[PaymentGuard] Blocked — no sessionStorage data and no valid :id param. ' +
    'idParam=%s | hasTempData=%s',
    idParam,
    String(!!tempData),
  );
  return router.createUrlTree(['/offers']);
};
