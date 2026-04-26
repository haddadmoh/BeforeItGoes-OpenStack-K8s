import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { OfferItemRequestDTO, OfferItemResponseDTO } from '../models/offer-item.model';
import { environment } from '../../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class OfferItemService {

  private readonly base = `${environment.apiBaseUrl}/api`;

  constructor(private http: HttpClient) {}

  getItems(offerId: number): Observable<OfferItemResponseDTO[]> {
    return this.http.get<OfferItemResponseDTO[]>(`${this.base}/offers/${offerId}/items`);
  }

  addItem(offerId: number, dto: OfferItemRequestDTO): Observable<OfferItemResponseDTO> {
    return this.http.post<OfferItemResponseDTO>(`${this.base}/offers/${offerId}/items`, dto);
  }

  updateItem(itemId: number, dto: OfferItemRequestDTO): Observable<OfferItemResponseDTO> {
    return this.http.put<OfferItemResponseDTO>(`${this.base}/offer-items/${itemId}`, dto);
  }

  deleteItem(itemId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/offer-items/${itemId}`);
  }
}
