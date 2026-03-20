import { Injectable }    from '@angular/core';
import { HttpClient }    from '@angular/common/http';
import { Router }        from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AuthResponse, SignInRequest, SignUpRequest } from '../models/auth.model';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly baseUrl = 'http://localhost:8089/backend/api/auth';

  private readonly TOKEN_KEY   = 'token';
  private readonly USER_KEY    = 'user';

  constructor(
    private http:   HttpClient,
    private router: Router
  ) {}

  // ── SignUp ──────────────────────────────────────────────

  signUp(payload: SignUpRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/signup`, payload).pipe(
      tap(res => this.saveSession(res))
    );
  }

  // ── SignIn ──────────────────────────────────────────────

  signIn(payload: SignInRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/signin`, payload).pipe(
      tap(res => this.saveSession(res))
    );
  }

  // ── Logout ──────────────────────────────────────────────

  logout(): void {
    // Appel backend optionnel (pour invalider le token côté serveur)
    this.http.post(`${this.baseUrl}/logout`, {}).subscribe({
      complete: () => this.clearSession(),
      error:    () => this.clearSession()
    });
  }

  // ── Session ─────────────────────────────────────────────

  private saveSession(res: AuthResponse): void {
    localStorage.setItem(this.TOKEN_KEY, res.token);
    localStorage.setItem(this.USER_KEY,  JSON.stringify(res));
  }

  private clearSession(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.router.navigate(['/login']);
  }

  // ── Getters ─────────────────────────────────────────────

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getCurrentUser(): AuthResponse | null {
    const raw = localStorage.getItem(this.USER_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  getRole(): string | null {
    return this.getCurrentUser()?.role ?? null;
  }

  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) return false;

    // Vérifier l'expiration du token
    try {
      const payload  = JSON.parse(atob(token.split('.')[1]));
      const expMs    = payload.exp * 1000;
      return Date.now() < expMs;
    } catch {
      return false;
    }
  }

  isVendor(): boolean { return this.getRole() === 'VENDOR'; }
  isClient(): boolean { return this.getRole() === 'CLIENT'; }

  // ── Redirection selon le rôle ───────────────────────────

  redirectAfterLogin(): void {
    const role = this.getRole();
    if (role === 'VENDOR') {
      this.router.navigate(['/offers']);
    } else {
      this.router.navigate(['/home']);
    }
  }
}