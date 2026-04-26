import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, finalize, map, of, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  ApiMessageResponse,
  AuthResponseDto,
  ChangePasswordRequestDto,
  ExternalAuthProviderDto,
  EmailVerificationResponseDto,
  RecaptchaConfigResponseDto,
  SignInRequestDto,
  SignUpRequestDto,
  SignUpResponseDto,
  UserProfileResponseDto,
  UserProfileUpdateRequestDto,
} from '../models/auth.model';

const STORAGE_KEY = 'beforeitgoes.front.auth';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly http = inject(HttpClient);
  private readonly authUrl = `${environment.apiBaseUrl}/api/auth`;
  private readonly profileUrl = `${environment.apiBaseUrl}/api/users/me`;

  readonly session = signal<AuthResponseDto | null>(this.readStoredSession());

  readonly isAuthenticated = computed(() => this.hasValidSession());
  readonly currentRole = computed(() => this.session()?.role ?? null);
  readonly currentUserName = computed(() => this.session()?.fullName ?? '');
  readonly canAccessAdmin = computed(() => this.currentRole() === 'ADMIN' && this.isAuthenticated());

  // ================= LOGIN =================
  signIn(payload: SignInRequestDto): Observable<AuthResponseDto> {
    return this.http.post<AuthResponseDto>(`${this.authUrl}/signin`, payload).pipe(
      tap((response) => this.persistSession(response)),
    );
  }

  // ================= HELPERS =================
  getToken(): string | null {
    return this.session()?.token ?? null;
  }

  isLoggedIn(): boolean {
    return !!this.session();
  }

  getCurrentUser() {
    return this.session();
  }

  isVendor(): boolean {
    return this.currentRole() === 'VENDOR';
  }

  isClient(): boolean {
    return this.currentRole() === 'CLIENT';
  }

  // ================= PROFILE =================
  getProfile(): Observable<UserProfileResponseDto> {
    return this.http.get<UserProfileResponseDto>(this.profileUrl).pipe(
      tap((profile) => this.mergeProfile(profile)),
    );
  }

  updateProfile(payload: UserProfileUpdateRequestDto): Observable<UserProfileResponseDto> {
    return this.http.put<UserProfileResponseDto>(this.profileUrl, payload).pipe(
      tap((profile) => this.mergeProfile(profile)),
    );
  }

  updateProfileWithFile(payload: UserProfileUpdateRequestDto, file: File | null): Observable<UserProfileResponseDto> {
    if (!file) {
      return this.updateProfile(payload);
    }
    const form = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (value !== null && value !== undefined) form.append(key, String(value));
    });
    form.append('photo', file);
    return this.http.put<UserProfileResponseDto>(this.profileUrl, form).pipe(
      tap((profile) => this.mergeProfile(profile)),
    );
  }

  // ================= SIGN UP =================
  signUp(payload: SignUpRequestDto): Observable<ApiMessageResponse> {
    return this.http.post<ApiMessageResponse>(`${this.authUrl}/signup`, payload);
  }

  signUpWithFile(payload: SignUpRequestDto, file: File | null): Observable<ApiMessageResponse> {
    if (!file) {
      return this.signUp(payload);
    }
    const form = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (value !== null && value !== undefined) form.append(key, String(value));
    });
    form.append('photo', file);
    return this.http.post<ApiMessageResponse>(`${this.authUrl}/signup`, form);
  }

  // ================= RECAPTCHA =================
  getRecaptchaConfig(): Observable<RecaptchaConfigResponseDto> {
    return this.http.get<RecaptchaConfigResponseDto>(`${this.authUrl}/recaptcha-config`);
  }

  // ================= SECURITY =================
  changePassword(payload: ChangePasswordRequestDto): Observable<ApiMessageResponse> {
    return this.http.put<ApiMessageResponse>(`${this.profileUrl}/change-password`, payload);
  }

  deactivateAccount(): Observable<ApiMessageResponse> {
    return this.http.put<ApiMessageResponse>(`${this.profileUrl}/deactivate`, {});
  }

  confirmEmail(token: string): Observable<EmailVerificationResponseDto> {
    return this.http.get<EmailVerificationResponseDto>(`${this.authUrl}/confirm-email`, {
      params: { token }
    });
  }

  // ================= EXTERNAL AUTH =================
  getExternalProviders(app: string = 'front'): Observable<ExternalAuthProviderDto[]> {
    return this.http.get<ExternalAuthProviderDto[]>(`${this.authUrl}/external/providers`, {
      params: { app }
    });
  }

  startExternalSignIn(registrationId: string, app: string = 'front') {
    window.location.href = `${this.authUrl}/external/${registrationId}?app=${app}`;
  }

  acceptExternalToken(token: string) {
    const session: AuthResponseDto = {
      token,
      expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      role: 'CLIENT',
      fullName: '',
      email: '',
      userId: 0,
      status: 'ACTIVE',
      expiresInMs: 3600 * 1000
    };

    this.persistSession(session);
    return this.getProfile();
  }

  // ================= SESSION =================
  validateSession(): Observable<boolean> {
    const token = this.getToken();

    if (!token) {
      this.forceLogout();
      return of(false);
    }

    return this.getProfile().pipe(
      map(() => true),
      catchError(() => {
        this.forceLogout();
        return of(false);
      }),
    );
  }

  logout(): Observable<void> {
    const token = this.getToken();

    const request = token
      ? this.http.post<ApiMessageResponse>(`${this.authUrl}/logout`, {}).pipe(
          map(() => void 0),
          catchError(() => of(void 0)),
        )
      : of(void 0);

    return request.pipe(finalize(() => this.forceLogout()));
  }

  forceLogout(): void {
    this.clearSession();
  }

  // ================= INTERNAL =================
  private hasValidSession(): boolean {
    const currentSession = this.session();
    if (!currentSession) return false;

    const isValid = new Date(currentSession.expiresAt).getTime() > Date.now();

    if (!isValid) this.forceLogout();
    return isValid;
  }

  private mergeProfile(profile: UserProfileResponseDto): void {
    const currentSession = this.session();
    if (!currentSession) return;

    this.persistSession({
      ...currentSession,
      userId: profile.id,
      fullName: profile.fullName,
      email: profile.email,
      role: profile.role,
      status: profile.status,
    });
  }

  private persistSession(session: AuthResponseDto): void {
    this.session.set(session);

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    }
  }

  private clearSession(): void {
    this.session.set(null);

    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  private readStoredSession(): AuthResponseDto | null {
    try {
      if (typeof localStorage === 'undefined') return null;

      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;

      const session = JSON.parse(raw) as AuthResponseDto;

      return new Date(session.expiresAt).getTime() > Date.now()
        ? session
        : null;

    } catch {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
      return null;
    }
  }
}