import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type ReclamationStatus = 'OUVERTE' | 'EN_COURS' | 'RESOLUE' | 'REJETEE';
export type ReclamationType = 'PANIER_NON_CONFORME' | 'COMMERCE_ABSENT' | 'FRAUDE' | 'AUTRE';

export interface ReclamationDto {
  id: number;
  sujet: string;
  description: string;
  type: ReclamationType;
  status: ReclamationStatus;
  priority: string;
  anonymous: boolean; // ✅
  adminResponse: string | null;
  createdAt: string;
  offer: { id: number; title: string } | null;
  client: { id: number; fullName: string; email: string } | null;
}

export interface ReclamationPageResponse {
  content: ReclamationDto[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

// ✅ DTO pour la suggestion de réponse IA
export interface ResponseSuggestionDto {
  suggestion: string;
  tone: 'professional' | 'empathetic' | 'firm' | string;
  confidence: number;
}

@Injectable({ providedIn: 'root' })
export class ReclamationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/reclamations`;

  getAll(page = 0, size = 10, search = '', status = ''): Observable<ReclamationPageResponse> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    if (search) params = params.set('search', search);
    if (status) params = params.set('status', status);
    return this.http.get<ReclamationPageResponse>(this.baseUrl, { params });
  }

  getById(id: number): Observable<ReclamationDto> {
    return this.http.get<ReclamationDto>(`${this.baseUrl}/${id}`);
  }

  traiter(id: number, status: ReclamationStatus, adminResponse: string): Observable<ReclamationDto> {
    return this.http.put<ReclamationDto>(
      `${this.baseUrl}/${id}/traiter`,
      null,
      { params: new HttpParams().set('status', status).set('adminResponse', adminResponse) }
    );
  }

  // ✅ Historique
  getHistory(id: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/${id}/history`);
  }

  // ✅ Chat
  getMessages(id: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/${id}/messages`);
  }

  sendMessage(id: number, dto: { content: string; senderId: number }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/${id}/messages`, dto);
  }

  // ✅ Génération de réponse admin via IA (Groq/Kimi)
suggestResponse(id: number): Observable<ResponseSuggestionDto> {
  return this.http.post<ResponseSuggestionDto>(
    `${this.baseUrl}/${id}/suggest-response`,
    null
  );
}
}