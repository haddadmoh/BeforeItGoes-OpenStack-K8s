import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AdminRecyclingService {
  private http = inject(HttpClient);

  private wasteLotsUrl = 'http://localhost:8089/api/recycling/waste-lots';
  private collectionsUrl = 'http://localhost:8089/api/recycling/collections';

  getWasteLots(): Observable<any[]> {
    return this.http.get<any[]>(this.wasteLotsUrl);
  }

  deleteWasteLot(id: number): Observable<void> {
    return this.http.delete<void>(`${this.wasteLotsUrl}/${id}`);
  }

  getCollections(): Observable<any[]> {
    return this.http.get<any[]>(this.collectionsUrl);
  }

  deleteCollection(id: number): Observable<void> {
    return this.http.delete<void>(`${this.collectionsUrl}/${id}`);
  }
}