import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { PublicDirectoryUserDto } from '../models/directory.model';

@Injectable({ providedIn: 'root' })
export class DirectoryService {
  private readonly http = inject(HttpClient);
  private readonly publicUrl = `${environment.apiBaseUrl}/api/public`;

  getVendors(): Observable<PublicDirectoryUserDto[]> {
    return this.http.get<PublicDirectoryUserDto[]>(`${this.publicUrl}/vendors`);
  }

  getRecyclePartners(): Observable<PublicDirectoryUserDto[]> {
    return this.http.get<PublicDirectoryUserDto[]>(`${this.publicUrl}/recycle-partners`);
  }
}
