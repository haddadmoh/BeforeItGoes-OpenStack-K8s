import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AiWasteResponse {
  predictedType: string;
  recyclable: boolean;
  confidence: number;
  recommendedTreatment: string;
  recommendationReason: string;

  // 🔥 AJOUT ICI
  topPredictions?: {
    label: string;
    score: number;
  }[];
}

@Injectable({
  providedIn: 'root'
})
export class WasteAiService {

  private apiUrl = 'http://localhost:8089/backend/api/ai/waste';

  constructor(private http: HttpClient) {}

  analyze(file: File): Observable<AiWasteResponse> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<AiWasteResponse>(
      `${this.apiUrl}/analyze`,
      formData
    );
  }
}