import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-external-auth-callback',
  imports: [CommonModule],
  template: `
    <section class="auth-shell section-bg-1">
      <div class="container">
        <div class="row justify-content-center">
          <div class="col-xl-5 col-lg-6">
            <div class="auth-card text-center">
              <h2 class="section-title">{{ errorMessage ? 'External Sign-In Failed' : 'Finalizing Sign-In' }}</h2>
              <p *ngIf="!errorMessage">Please wait while we secure your BeforeItGoes session.</p>
              <div *ngIf="errorMessage" class="alert alert-danger mb-20">{{ errorMessage }}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
  styleUrl: '../sign-in/sign-in.component.scss',
})
export class ExternalAuthCallbackComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  errorMessage = '';

  ngOnInit(): void {
    const fragment = this.route.snapshot.fragment ?? '';
    const params = new URLSearchParams(fragment);
    const token = params.get('token');
    const error = params.get('error');
    const message = params.get('message');

    if (error || !token) {
      this.redirectToSignIn(message || 'The external sign-in flow did not return a valid session.');
      return;
    }

    this.authService.acceptExternalToken(token).subscribe({
      next: (response) => {
        if (response.role === 'ADMIN') {
          this.authService.forceLogout();
          this.redirectToSignIn('Administrator accounts must sign in with local credentials.');
          return;
        }

        void this.router.navigateByUrl('/profile');
      },
      error: (authError) => {
        this.redirectToSignIn(
          this.extractErrorMessage(authError, 'Unable to finalize the external sign-in flow.'),
        );
      },
    });
  }

  private redirectToSignIn(message: string): void {
    this.errorMessage = message;
    void this.router.navigate(['/sign-in'], {
      queryParams: {
        reason: 'external',
        message,
      },
    });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof Error && error.message.trim()) {
      return error.message;
    }

    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return fallback;
    }

    if (typeof error.error.message === 'string' && error.error.message.trim()) {
      return error.error.message;
    }

    return fallback;
  }
}
