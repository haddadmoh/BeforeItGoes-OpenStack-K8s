import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { CreateReclamationDto, ReclamationDto } from '../models/reclamation.model';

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
    const params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    return this.http.get<ReclamationPageResponse>(this.reclamationUrl, { params });
  }
  update(id: number, reclamation: CreateReclamationDto): Observable<ReclamationDto> {
  return this.http.put<ReclamationDto>(
    `${this.reclamationUrl}/${id}`,
    reclamation
  );
}

delete(id: number): Observable<void> {
  return this.http.delete<void>(`${this.reclamationUrl}/${id}`);
}
}