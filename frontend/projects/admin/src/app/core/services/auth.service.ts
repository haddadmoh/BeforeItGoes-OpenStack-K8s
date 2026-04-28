import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, finalize, map, of, tap, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthResponseDto, SignInRequestDto, UserProfileResponseDto } from '../models/user.model';

const STORAGE_KEY = 'beforeitgoes.admin.auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly authUrl = `${environment.apiBaseUrl}/api/auth`;
  private readonly profileUrl = `${environment.apiBaseUrl}/api/users/me`;
  private readonly storageHandler = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) {
      return;
    }

    this.session.set(this.readStoredSession());
  };

  readonly session = signal<AuthResponseDto | null>(this.readStoredSession());
  readonly isAuthenticated = computed(() => this.hasValidSession());
  readonly currentUserName = computed(() => this.session()?.fullName ?? '');
  readonly currentRole = computed(() => this.session()?.role ?? null);
  readonly canAccessAdmin = computed(() => this.currentRole() === 'ADMIN' && this.isAuthenticated());

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.storageHandler);
    }
  }

  signIn(payload: SignInRequestDto): Observable<AuthResponseDto> {
    return this.http.post<AuthResponseDto>(`${this.authUrl}/signin`, payload).pipe(
      map((response) => this.ensureAdminSession(response)),
      tap((response) => this.persistSession(response)),
    );
  }

  acceptTransferredToken(token: string): Observable<void> {
    const session = this.buildSessionFromToken(token);

    if (!session || session.role !== 'ADMIN') {
      return throwError(() => new Error('Admin access is allowed only for admin accounts.'));
    }

    this.persistSession(session);

    return this.refreshProfile().pipe(
      map(() => void 0),
      catchError((error) => {
        this.forceLogout();
        return throwError(() => error);
      }),
    );
  }

  refreshProfile(): Observable<UserProfileResponseDto> {
    return this.http.get<UserProfileResponseDto>(this.profileUrl).pipe(
      tap((profile) => this.mergeProfile(profile)),
    );
  }

  validateSession(): Observable<boolean> {
    const currentSession = this.session();
    if (!currentSession) {
      this.forceLogout();
      return of(false);
    }

    if (this.isSessionExpired(currentSession)) {
      this.forceLogout();
      return of(false);
    }

    return this.refreshProfile().pipe(
      map(() => true),
      catchError((error: unknown) => {
        if (this.isHardSessionFailure(error)) {
          this.forceLogout();
          return of(false);
        }
        return of(false);
      }),
    );
  }

  getToken(): string | null {
    return this.hasValidSession() ? this.session()?.token ?? null : null;
  }

  getSessionId(): string | null {
    return this.hasValidSession() ? this.session()?.sessionId ?? null : null;
  }

  logout(): Observable<void> {
    const token = this.getToken();
    const request = token
      ? this.http.post<void>(`${this.authUrl}/logout`, {}).pipe(
          map(() => void 0),
          catchError(() => of(void 0)),
        )
      : of(void 0);

    return request.pipe(finalize(() => this.forceLogout()));
  }

  forceLogout(): void {
    this.session.set(null);

    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  openFrontPortal(): void {
    if (typeof window !== 'undefined') {
      window.location.assign(environment.frontAppUrl);
    }
  }

  private ensureAdminSession(session: AuthResponseDto): AuthResponseDto {
    if (session.role !== 'ADMIN') {
      throw new Error('Admin access is allowed only for admin accounts.');
    }

    return session;
  }

  private mergeProfile(profile: UserProfileResponseDto): void {
    const currentSession = this.session();
    if (!currentSession) {
      return;
    }

    const nextSession: AuthResponseDto = {
      ...currentSession,
      userId: profile.id,
      fullName: profile.fullName,
      email: profile.email,
      role: profile.role,
      status: profile.status,
    };

    this.persistSession(this.ensureAdminSession(nextSession));
  }

  private hasValidSession(): boolean {
    const currentSession = this.session();

    if (!currentSession) {
      return false;
    }

    return !this.isSessionExpired(currentSession);
  }

  private persistSession(session: AuthResponseDto): void {
    this.session.set(session);

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    }
  }

  private readStoredSession(): AuthResponseDto | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    const rawValue = localStorage.getItem(STORAGE_KEY);
    if (!rawValue) {
      return null;
    }

    try {
      const session = JSON.parse(rawValue) as AuthResponseDto;
      if (this.isSessionExpired(session)) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }

      return session;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  }

  private buildSessionFromToken(token: string): AuthResponseDto | null {
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as {
        sub?: string;
        role?: string;
        userId?: number;
        sessionId?: string;
        exp?: number;
      };

      if (!payload.sub || !payload.role || !payload.exp || !payload.sessionId) {
        return null;
      }

      return {
        userId: payload.userId ?? 0,
        fullName: payload.sub,
        email: payload.sub,
        role: payload.role as AuthResponseDto['role'],
        status: 'ACTIVE',
        sessionId: payload.sessionId,
        token,
        expiresInMs: Math.max(0, payload.exp * 1000 - Date.now()),
        expiresAt: new Date(payload.exp * 1000).toISOString(),
      };
    } catch {
      return null;
    }
  }

  private isSessionExpired(session: AuthResponseDto): boolean {
    const expiresAt = new Date(session.expiresAt).getTime();
    if (Number.isFinite(expiresAt)) {
      return expiresAt <= Date.now();
    }

    const tokenExpiry = this.readTokenExpiryMs(session.token);
    if (tokenExpiry) {
      return tokenExpiry <= Date.now();
    }

    return true;
  }

  private readTokenExpiryMs(token: string | null | undefined): number | null {
    if (!token) {
      return null;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
      return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
    } catch {
      return null;
    }
  }

  private isHardSessionFailure(error: unknown): boolean {
    return error instanceof HttpErrorResponse && (error.status === 401 || error.status === 423);
  }
}
