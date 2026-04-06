import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { PredictionDto } from '../models/reclamation.model';
import {
  CreateReclamationDto,
  ReclamationDto,
  ReclamationHistoryDto,
  ReclamationMessageDto,
  SendMessageDto,
} from '../models/reclamation.model';

export interface ReclamationPageResponse {
  content: ReclamationDto[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

@Injectable({ providedIn: 'root' })
export class ReclamationService {
  private readonly http = inject(HttpClient);
  private readonly reclamationUrl = `${environment.apiBaseUrl}/api/reclamations`;

  create(
    reclamation: CreateReclamationDto,
    clientId: number,
    offerId: number
  ): Observable<ReclamationDto> {
    const params = new HttpParams()
      .set('clientId', String(clientId))
      .set('offerId', String(offerId));
    return this.http.post<ReclamationDto>(this.reclamationUrl, reclamation, { params });
  }
getAll(page = 0, size = 5): Observable<ReclamationPageResponse> {
  // ✅ clientId récupéré depuis le token — à injecter dans le service
  const params = new HttpParams()
    .set('page', String(page))
    .set('size', String(size));
  return this.http.get<ReclamationPageResponse>(this.reclamationUrl, { params });
}
  getById(id: number): Observable<ReclamationDto> {
    return this.http.get<ReclamationDto>(`${this.reclamationUrl}/${id}`);
  }

  update(id: number, reclamation: CreateReclamationDto): Observable<ReclamationDto> {
    return this.http.put<ReclamationDto>(`${this.reclamationUrl}/${id}`, reclamation);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.reclamationUrl}/${id}`);
  }

  // ✅ Historique
  getHistory(id: number): Observable<ReclamationHistoryDto[]> {
    return this.http.get<ReclamationHistoryDto[]>(
      `${this.reclamationUrl}/${id}/history`
    );
  }

  // ✅ Chat
  getMessages(id: number): Observable<ReclamationMessageDto[]> {
    return this.http.get<ReclamationMessageDto[]>(
      `${this.reclamationUrl}/${id}/messages`
    );
  }

  sendMessage(id: number, dto: SendMessageDto): Observable<ReclamationMessageDto> {
    return this.http.post<ReclamationMessageDto>(
      `${this.reclamationUrl}/${id}/messages`,
      dto
    );
  }

getAllByClient(clientId: number, page = 0, size = 5): Observable<ReclamationPageResponse> {
  const params = new HttpParams()
    .set('clientId', String(clientId)) // ✅
    .set('page', String(page))
    .set('size', String(size));
  return this.http.get<ReclamationPageResponse>(this.reclamationUrl, { params });
}

  // ✅ Réclamations sur les offres du vendor — lecture seule
  getByVendorOffers(vendorId: number, page = 0, size = 5): Observable<ReclamationPageResponse> {
    const params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    return this.http.get<ReclamationPageResponse>(
      `${this.reclamationUrl}/vendor/${vendorId}`,
      { params }
    );
  }

  predict(type: string, priority: string): Observable<PredictionDto> {
  const params = new HttpParams()
    .set('type', type)
    .set('priority', priority);
  return this.http.get<PredictionDto>(
    `${environment.apiBaseUrl}/api/reclamations/predict`,
    { params }
  );
}
}