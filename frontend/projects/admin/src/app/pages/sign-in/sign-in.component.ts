import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-sign-in',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './sign-in.component.html',
  styleUrl: './sign-in.component.scss',
})
export class SignInComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  isSubmitting = false;
  infoMessage = '';
  errorMessage = '';

  readonly signInForm = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  ngOnInit(): void {
    const reason = this.route.snapshot.queryParamMap.get('reason');
    const transferredToken = this.route.snapshot.queryParamMap.get('token');

    if (reason === 'expired') {
      this.infoMessage = 'Your admin session expired. Please sign in again.';
    } else if (reason === 'blocked') {
      this.infoMessage = 'This account is blocked and cannot access the admin space.';
    }

    if (transferredToken) {
      this.isSubmitting = true;
      this.authService.acceptTransferredToken(transferredToken).subscribe({
        next: () => {
          this.isSubmitting = false;
          void this.router.navigateByUrl('/admin/dashboard');
        },
        error: (error) => {
          this.authService.forceLogout();
          this.isSubmitting = false;
          this.errorMessage = this.extractErrorMessage(error, 'Unable to validate the transferred admin session.');
        },
      });
    }
  }

  submit(): void {
    if (this.signInForm.invalid) {
      this.signInForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    this.authService
      .signIn({
        email: (this.signInForm.controls.email.value ?? '').trim(),
        password: this.signInForm.controls.password.value ?? '',
      })
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          const redirectTo = this.route.snapshot.queryParamMap.get('redirectTo') || '/admin/dashboard';
          void this.router.navigateByUrl(redirectTo);
        },
        error: (error) => {
          this.isSubmitting = false;
          this.errorMessage = this.extractErrorMessage(error, 'Unable to sign in to the admin space.');
        },
      });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof Error && error.message) {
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
