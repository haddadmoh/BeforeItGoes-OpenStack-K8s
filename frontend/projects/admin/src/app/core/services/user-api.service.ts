import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiMessageResponse, UserDetailsResponseDto, UserFilters, UserListResponseDto } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserApiService {
  private readonly http = inject(HttpClient);
  private readonly usersUrl = `${environment.apiBaseUrl}/api/admin/users`;

  getUsers(filters?: UserFilters): Observable<UserListResponseDto[]> {
    let params = new HttpParams();

    if (filters?.query?.trim()) {
      params = params.set('q', filters.query.trim());
    }
    if (filters?.role) {
      params = params.set('role', filters.role);
    }
    if (filters?.status) {
      params = params.set('status', filters.status);
    }

    return this.http.get<UserListResponseDto[]>(this.usersUrl, { params });
  }

  getUserById(id: number): Observable<UserDetailsResponseDto> {
    return this.http.get<UserDetailsResponseDto>(`${this.usersUrl}/${id}`);
  }

  blockUser(id: number): Observable<ApiMessageResponse> {
    return this.http.put<ApiMessageResponse>(`${this.usersUrl}/${id}/block`, {});
  }

  unblockUser(id: number): Observable<ApiMessageResponse> {
    return this.http.put<ApiMessageResponse>(`${this.usersUrl}/${id}/unblock`, {});
  }
}
