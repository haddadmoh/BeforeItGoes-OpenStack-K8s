import { Injectable }  from '@angular/core';
import { HttpClient }  from '@angular/common/http';
import { Observable }  from 'rxjs';
import { OfferItemRequestDTO, OfferItemResponseDTO } from '../models/offer-item.model';

@Injectable({ providedIn: 'root' })
export class OfferItemService {

  private readonly base = 'http://localhost:8089/backend/api';

  constructor(private http: HttpClient) {}

  // ✅ GET /api/offers/{offerId}/items
  getItems(offerId: number): Observable<OfferItemResponseDTO[]> {
    return this.http.get<OfferItemResponseDTO[]>(`${this.base}/offers/${offerId}/items`);
  }

  // ✅ POST /api/offers/{offerId}/items
  addItem(offerId: number, dto: OfferItemRequestDTO): Observable<OfferItemResponseDTO> {
    return this.http.post<OfferItemResponseDTO>(`${this.base}/offers/${offerId}/items`, dto);
  }

  // ✅ PUT /api/offer-items/{itemId}
  updateItem(itemId: number, dto: OfferItemRequestDTO): Observable<OfferItemResponseDTO> {
    return this.http.put<OfferItemResponseDTO>(`${this.base}/offer-items/${itemId}`, dto);
  }

  // ✅ DELETE /api/offer-items/{itemId}
  deleteItem(itemId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/offer-items/${itemId}`);
  }
}