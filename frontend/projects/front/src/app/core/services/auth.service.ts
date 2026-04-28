import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, finalize, map, of, tap, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  ApiMessageResponse,
  AuthResponseDto,
  ChangePasswordRequestDto,
  EmailVerificationCodeRequestDto,
  EmailVerificationResponseDto,
  ExternalAuthProviderDto,
  FaceOperationResponseDto,
  FaceStatusResponseDto,
  FaceVerifyRequestDto,
  ForgotPasswordRequestDto,
  PasswordResetTokenStatusResponseDto,
  RecaptchaConfigResponseDto,
  ResendVerificationCodeRequestDto,
  ResetPasswordRequestDto,
  SignInRequestDto,
  SignUpRequestDto,
  SignUpResponseDto,
  UserProfileResponseDto,
  UserProfileUpdateRequestDto,
} from '../models/auth.model';
import { AvatarConfig, normalizeAvatarConfig } from '../models/avatar.model';

const STORAGE_KEY = 'beforeitgoes.front.auth';
const REMEMBERED_ACCOUNTS_KEY = 'beforeitgoes.front.rememberedAccounts';
const AVATAR_STORAGE_KEY_PREFIX = 'beforeitgoes.front.avatar';

export interface RememberedAccount {
  userId: number;
  fullName: string;
  email: string;
  role: AuthResponseDto['role'];
  avatarUrl: string | null;
  avatar?: AvatarConfig | null;
  rememberToken: string | null;
  lastLoginAt: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly authUrl = `${environment.apiBaseUrl}/api/auth`;
  private readonly faceUrl = `${environment.apiBaseUrl}/api/face`;
  private readonly profileUrl = `${environment.apiBaseUrl}/api/users/me`;
  private readonly storageHandler = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) {
      return;
    }

    this.session.set(this.readStoredSession());
  };

  readonly session = signal<AuthResponseDto | null>(this.readStoredSession());
  readonly isAuthenticated = computed(() => this.hasValidSession());
  readonly currentRole = computed(() => this.session()?.role ?? null);
  readonly currentUserName = computed(() => this.session()?.fullName ?? '');
  readonly canAccessAdmin = computed(() => this.currentRole() === 'ADMIN' && this.isAuthenticated());

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.storageHandler);
    }
  }

  signIn(payload: SignInRequestDto, rememberAccount = false): Observable<AuthResponseDto> {
    return this.http.post<AuthResponseDto>(`${this.authUrl}/signin`, { ...payload, rememberAccount }).pipe(
      tap((response) => {
        this.persistSession(response);
        if (rememberAccount) {
          this.rememberAccount(response);
        }
      }),
    );
  }

  signUp(payload: SignUpRequestDto): Observable<SignUpResponseDto> {
    return this.http.post<SignUpResponseDto>(`${this.authUrl}/signup`, payload);
  }

  verifyFaceId(payload: FaceVerifyRequestDto): Observable<AuthResponseDto> {
    return this.http.post<AuthResponseDto>(`${this.faceUrl}/verify`, payload).pipe(
      tap((response) => {
        this.persistSession(response);
        this.rememberAccount(response);
      }),
    );
  }

  quickLogin(account: RememberedAccount): Observable<AuthResponseDto> {
    if (!account.rememberToken) {
      return throwError(() => new Error('Session expired, please sign in again.'));
    }

    return this.http.post<AuthResponseDto>(`${this.authUrl}/quick-login`, {
      userId: account.userId,
      rememberToken: account.rememberToken,
    }).pipe(
      tap((response) => {
        this.persistSession(response);
        this.rememberAccount(response, account.avatarUrl, account.avatar ?? null);
      }),
    );
  }

  enrollFaceId(imageBase64: string): Observable<FaceOperationResponseDto> {
    return this.http.post<FaceOperationResponseDto>(`${this.faceUrl}/enroll`, { imageBase64 });
  }

  reEnrollFaceId(imageBase64: string): Observable<FaceOperationResponseDto> {
    return this.http.post<FaceOperationResponseDto>(`${this.faceUrl}/re-enroll`, { imageBase64 });
  }

  getFaceIdStatus(): Observable<FaceStatusResponseDto> {
    return this.http.get<FaceStatusResponseDto>(`${this.faceUrl}/status`);
  }

  removeFaceId(): Observable<FaceOperationResponseDto> {
    return this.http.delete<FaceOperationResponseDto>(this.faceUrl);
  }

  signUpWithFile(payload: SignUpRequestDto, photo: File | null): Observable<SignUpResponseDto> {
    return this.http.post<SignUpResponseDto>(`${this.authUrl}/signup`, this.buildSignUpFormData(payload, photo));
  }

  getRecaptchaConfig(): Observable<RecaptchaConfigResponseDto> {
    return this.http.get<RecaptchaConfigResponseDto>(`${this.authUrl}/recaptcha-config`);
  }

  verifyEmailCode(payload: EmailVerificationCodeRequestDto): Observable<EmailVerificationResponseDto> {
    return this.http.post<EmailVerificationResponseDto>(`${this.authUrl}/verify-email`, payload);
  }

  resendVerificationCode(payload: ResendVerificationCodeRequestDto): Observable<ApiMessageResponse> {
    return this.http.post<ApiMessageResponse>(`${this.authUrl}/resend-verification-code`, payload);
  }

  requestPasswordReset(payload: ForgotPasswordRequestDto): Observable<ApiMessageResponse> {
    return this.http.post<ApiMessageResponse>(`${this.authUrl}/forgot-password`, payload);
  }

  validateResetPasswordToken(token: string): Observable<PasswordResetTokenStatusResponseDto> {
    return this.http.get<PasswordResetTokenStatusResponseDto>(`${this.authUrl}/reset-password/validate`, {
      params: { token },
    });
  }

  resetPassword(payload: ResetPasswordRequestDto): Observable<ApiMessageResponse> {
    return this.http.post<ApiMessageResponse>(`${this.authUrl}/reset-password`, payload);
  }

  getExternalProviders(app: 'front' | 'admin' = 'front'): Observable<ExternalAuthProviderDto[]> {
    return this.http.get<ExternalAuthProviderDto[]>(`${this.authUrl}/external/providers`, {
      params: { app },
    });
  }

  startExternalSignIn(registrationId: string, app: 'front' | 'admin' = 'front'): void {
    if (typeof window === 'undefined') {
      return;
    }

    window.location.assign(`${this.authUrl}/external/${registrationId}?app=${app}`);
  }

  acceptExternalToken(token: string): Observable<AuthResponseDto> {
    const session = this.buildSessionFromToken(token);
    if (!session) {
      return throwError(() => new Error('The external authentication token is invalid.'));
    }

    this.persistSession(session);

    return this.getProfile().pipe(
      map(() => this.session() as AuthResponseDto),
      catchError((error) => {
        this.forceLogout();
        return throwError(() => error);
      }),
    );
  }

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

  updateProfileWithFile(payload: UserProfileUpdateRequestDto, photo: File | null): Observable<UserProfileResponseDto> {
    return this.http.put<UserProfileResponseDto>(this.profileUrl, this.buildProfileFormData(payload, photo)).pipe(
      tap((profile) => this.mergeProfile(profile)),
    );
  }

  changePassword(payload: ChangePasswordRequestDto): Observable<ApiMessageResponse> {
    return this.http.put<ApiMessageResponse>(`${this.profileUrl}/change-password`, payload);
  }

  deactivateAccount(): Observable<ApiMessageResponse> {
    return this.http.put<ApiMessageResponse>(`${this.profileUrl}/deactivate`, {});
  }

  validateSession(): Observable<boolean> {
    const currentSession = this.session();
    if (!currentSession) {
      this.clearSession();
      return of(false);
    }

    if (this.isSessionExpired(currentSession)) {
      this.forceLogout();
      return of(false);
    }

    return this.getProfile().pipe(
      map(() => true),
      catchError((error: unknown) => {
        if (this.isHardSessionFailure(error)) {
          this.forceLogout();
          return of(false);
        }

        return of(true);
      }),
    );
  }

  getToken(): string | null {
    return this.hasValidSession() ? this.session()?.token ?? null : null;
  }

  getSessionId(): string | null {
    return this.hasValidSession() ? this.session()?.sessionId ?? null : null;
  }

  getRememberedAccounts(): RememberedAccount[] {
    if (typeof localStorage === 'undefined') {
      return [];
    }

    const rawValue = localStorage.getItem(REMEMBERED_ACCOUNTS_KEY);
    if (!rawValue) {
      return [];
    }

    try {
      const accounts = JSON.parse(rawValue) as RememberedAccount[];
      return Array.isArray(accounts) ? accounts.filter((account) => !!account.email) : [];
    } catch {
      localStorage.removeItem(REMEMBERED_ACCOUNTS_KEY);
      return [];
    }
  }

  removeRememberedAccount(userIdOrEmail: number | string): void {
    const accounts = this.getRememberedAccounts().filter(
      (account) => account.userId !== userIdOrEmail && account.email !== userIdOrEmail,
    );
    this.persistRememberedAccounts(accounts);
  }

  updateRememberedAccountAvatar(userId: number, avatar: AvatarConfig): void {
    if (typeof localStorage === 'undefined' || !userId) {
      return;
    }

    const normalizedAvatar = normalizeAvatarConfig(avatar);
    const accounts = this.getRememberedAccounts();
    const nextAccounts = accounts.map((account) =>
      account.userId === userId
        ? { ...account, avatar: normalizedAvatar, avatarUrl: null }
        : account,
    );

    this.persistRememberedAccounts(nextAccounts);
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

  redirectToAdminPortal(token = this.getToken()): void {
    if (!token || typeof window === 'undefined') {
      return;
    }

    window.location.assign(`${environment.adminAppUrl}/sign-in?token=${encodeURIComponent(token)}`);
  }

  private hasValidSession(): boolean {
    const currentSession = this.session();

    if (!currentSession) {
      return false;
    }

    return !this.isSessionExpired(currentSession);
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
      photoUrl: profile.photoUrl,
    };

    this.persistSession(nextSession);
    this.rememberAccount(nextSession);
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
        sessionId: typeof payload.sessionId === 'string' ? payload.sessionId : '',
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

  private rememberAccount(
    session: AuthResponseDto,
    avatarUrl: string | null = null,
    avatar: AvatarConfig | null = null,
  ): void {
    if (typeof localStorage === 'undefined' || !session.userId || !session.email) {
      return;
    }

    const existing = this.getRememberedAccounts();
    const existingAccount = existing.find((account) => account.userId === session.userId || account.email === session.email);
    if (!session.rememberToken && !existingAccount) {
      return;
    }

    const nextAccount: RememberedAccount = {
      userId: session.userId,
      fullName: session.fullName,
      email: session.email,
      role: session.role,
      avatar: avatar ?? existingAccount?.avatar ?? this.readStoredAvatarConfig(session.userId),
      avatarUrl: avatarUrl ?? existingAccount?.avatarUrl ?? null,
      rememberToken: session.rememberToken ?? existingAccount?.rememberToken ?? null,
      lastLoginAt: new Date().toISOString(),
    };

    const nextAccounts = [
      nextAccount,
      ...existing.filter((account) => account.userId !== session.userId && account.email !== session.email),
    ].slice(0, 8);

    this.persistRememberedAccounts(nextAccounts);
  }

  private persistRememberedAccounts(accounts: RememberedAccount[]): void {
    if (typeof localStorage === 'undefined') {
      return;
    }

    localStorage.setItem(REMEMBERED_ACCOUNTS_KEY, JSON.stringify(accounts));
  }

  private readStoredAvatarConfig(userId: number): AvatarConfig | null {
    if (typeof localStorage === 'undefined' || !userId) {
      return null;
    }

    const rawValue = localStorage.getItem(`${AVATAR_STORAGE_KEY_PREFIX}.${userId}`);
    if (!rawValue) {
      return null;
    }

    try {
      return normalizeAvatarConfig(JSON.parse(rawValue) as Partial<AvatarConfig>);
    } catch {
      localStorage.removeItem(`${AVATAR_STORAGE_KEY_PREFIX}.${userId}`);
      return null;
    }
  }

  private buildSignUpFormData(payload: SignUpRequestDto, photo: File | null): FormData {
    const formData = new FormData();
    formData.set('fullName', payload.fullName);
    formData.set('email', payload.email);
    formData.set('phone', payload.phone ?? '');
    formData.set('address', payload.address ?? '');
    formData.set('city', payload.city ?? '');
    formData.set('postalCode', payload.postalCode ?? '');
    formData.set('openingTime', payload.openingTime ?? '');
    formData.set('closingTime', payload.closingTime ?? '');
    formData.set('description', payload.description ?? '');
    formData.set('recaptchaToken', payload.recaptchaToken);
    formData.set('role', payload.role);
    formData.set('password', payload.password);
    formData.set('confirmPassword', payload.confirmPassword);

    if (photo) {
      formData.set('photo', photo);
    }

    return formData;
  }

  private buildProfileFormData(payload: UserProfileUpdateRequestDto, photo: File | null): FormData {
    const formData = new FormData();
    formData.set('fullName', payload.fullName);
    formData.set('email', payload.email);
    formData.set('phone', payload.phone ?? '');
    formData.set('address', payload.address ?? '');
    formData.set('city', payload.city ?? '');
    formData.set('postalCode', payload.postalCode ?? '');
    formData.set('openingTime', payload.openingTime ?? '');
    formData.set('closingTime', payload.closingTime ?? '');
    formData.set('description', payload.description ?? '');
    formData.set('photoUrl', payload.photoUrl ?? '');

    if (photo) {
      formData.set('photo', photo);
    }

    return formData;
  }
}
