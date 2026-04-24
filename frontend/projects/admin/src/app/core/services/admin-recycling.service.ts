import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AdminUser {
  id?: number;
  fullName?: string;
  email?: string;
  role?: string;
  status?: string;
}

export interface AdminWasteLot {
  id?: number;
  wasteType: 'ORGANIC_FOOD' | 'NON_ORGANIC' | 'OTHER';
  quantity: number;
  status?:
    | 'DECLARED'
    | 'ASSIGNED'
    | 'COLLECTION_PLANNED'
    | 'COLLECTED'
    | 'PROCESSING'
    | 'RECYCLED'
    | 'DELIVERED'
    | 'CANCELLED';
  description?: string;
  rejectionReason?: string;
  createdAt?: string;
  vendor?: {
    id?: number;
    fullName?: string;
    email?: string;
  };
  recyclePartner?: {
    id?: number;
    fullName?: string;
    email?: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class AdminRecyclingService {
  private http = inject(HttpClient);

  private wasteLotsUrl = 'http://localhost:8089/backend/api/waste-lots';
  private usersUrl = 'http://localhost:8089/backend/api/admin/users';

  getWasteLots(): Observable<AdminWasteLot[]> {
    return this.http.get<AdminWasteLot[]>(this.wasteLotsUrl);
  }

  getActiveRecyclePartners(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(this.usersUrl);
  }

  assignPartner(wasteLotId: number, partnerId: number): Observable<AdminWasteLot> {
    return this.http.put<AdminWasteLot>(
      `${this.wasteLotsUrl}/${wasteLotId}/assign-partner/${partnerId}`,
      {}
    );
  }

  deleteWasteLot(id: number): Observable<void> {
    return this.http.delete<void>(`${this.wasteLotsUrl}/${id}`);
  }
}