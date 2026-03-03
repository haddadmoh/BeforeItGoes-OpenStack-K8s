import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  ChangePasswordRequestDto,
  UserRequestDto,
  UserResponseDto,
  UserUpdateRequestDto,
} from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserApiService {
  private readonly http = inject(HttpClient);
  private readonly usersUrl = `${environment.apiBaseUrl}/api/users`;

  getUsers(): Observable<UserResponseDto[]> {
    return this.http.get<UserResponseDto[]>(this.usersUrl);
  }

  getUserById(id: number): Observable<UserResponseDto> {
    return this.http.get<UserResponseDto>(`${this.usersUrl}/${id}`);
  }

  createUser(payload: UserRequestDto): Observable<UserResponseDto> {
    return this.http.post<UserResponseDto>(this.usersUrl, payload);
  }

  updateUser(id: number, payload: UserUpdateRequestDto): Observable<UserResponseDto> {
    return this.http.put<UserResponseDto>(`${this.usersUrl}/${id}`, payload);
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.usersUrl}/${id}`);
  }

  changePassword(id: number, payload: ChangePasswordRequestDto): Observable<void> {
    return this.http.put<void>(`${this.usersUrl}/${id}/change-password`, payload);
  }
}
