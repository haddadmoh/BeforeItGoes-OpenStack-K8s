import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { OfferItem, OfferItemFormValue } from '../models/offer-item.model';

@Injectable({ providedIn: 'root' })
export class OfferItemService {
  private readonly http = inject(HttpClient);
  private readonly offersUrl = `${environment.apiBaseUrl}/api/offers`;
  private readonly itemsUrl = `${environment.apiBaseUrl}/api/offer-items`;

  getItemsByOfferId(offerId: number): Observable<OfferItem[]> {
    return this.http.get<OfferItem[]>(`${this.offersUrl}/${offerId}/items`);
  }

  createItem(offerId: number, payload: OfferItemFormValue): Observable<OfferItem> {
    return this.http.post<OfferItem>(`${this.offersUrl}/${offerId}/items`, payload);
  }

  updateItem(itemId: number, payload: OfferItemFormValue): Observable<OfferItem> {
    return this.http.put<OfferItem>(`${this.itemsUrl}/${itemId}`, payload);
  }

  deleteItem(itemId: number): Observable<void> {
    return this.http.delete<void>(`${this.itemsUrl}/${itemId}`);
  }
}
