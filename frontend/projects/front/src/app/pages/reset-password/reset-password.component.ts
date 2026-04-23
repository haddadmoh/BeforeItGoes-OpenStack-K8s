import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { PasswordResetTokenStatusResult } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';
import { TranslationService } from '../../core/services/translation.service';

type ResetViewState = 'LOADING' | 'READY' | PasswordResetTokenStatusResult | 'SUCCESS' | 'ERROR';

const STRONG_PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;

@Component({
  selector: 'app-reset-password',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.scss',
})
export class ResetPasswordComponent implements OnInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly translationService = inject(TranslationService);

  state: ResetViewState = 'LOADING';
  message = 'We are checking your reset link.';
  isSubmitting = false;
  private token = '';

  readonly resetPasswordForm = this.formBuilder.group(
    {
      password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(STRONG_PASSWORD_PATTERN)]],
      confirmPassword: ['', [Validators.required]],
    },
    {
      validators: (control) => {
        const password = control.get('password')?.value;
        const confirmPassword = control.get('confirmPassword')?.value;
        if (!password || !confirmPassword) {
          return null;
        }
        return password === confirmPassword ? null : { passwordMismatch: true };
      },
    },
  );

  ngOnInit(): void {
    this.translatePage();

    this.token = this.route.snapshot.queryParamMap.get('token')?.trim() ?? '';
    if (!this.token) {
      this.state = 'INVALID_TOKEN';
      this.message = 'This reset link is invalid.';
      return;
    }

    this.authService.validateResetPasswordToken(this.token).subscribe({
      next: (response) => {
        this.state = 'READY';
        this.message = response.message;
      },
      error: (error) => {
        const result = this.extractResult(error);
        this.state = result;
        this.message = this.extractMessage(
          error,
          result === 'EXPIRED_TOKEN'
            ? 'This reset link has expired. Please request a new one.'
            : result === 'USED_TOKEN'
              ? 'This reset link has already been used.'
              : 'This reset link is invalid.',
        );
      },
    });
  }

  private translatePage(): void {
    globalThis.setTimeout(() => this.translationService.translatePage(this.host.nativeElement), 200);
  }

  submit(): void {
    if (this.state !== 'READY') {
      return;
    }

    if (this.resetPasswordForm.invalid) {
      this.resetPasswordForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;

    this.authService
      .resetPassword({
        token: this.token,
        password: this.resetPasswordForm.controls.password.value ?? '',
        confirmPassword: this.resetPasswordForm.controls.confirmPassword.value ?? '',
      })
      .subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.state = 'SUCCESS';
          this.message = response.message;
        },
        error: (error) => {
          this.isSubmitting = false;
          const result = this.extractResult(error);
          this.state = result;
          this.message = this.extractMessage(error, 'Unable to reset your password right now.');
        },
      });
  }

  goToSignIn(): void {
    void this.router.navigate(['/sign-in'], {
      queryParams: {
        reason: 'password-reset',
        message: 'Your password has been updated. Please sign in with your new password.',
      },
    });
  }

  private extractResult(error: unknown): 'INVALID_TOKEN' | 'EXPIRED_TOKEN' | 'USED_TOKEN' | 'ERROR' {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return 'ERROR';
    }

    const result = error.error.details?.result;
    return result === 'INVALID_TOKEN' || result === 'EXPIRED_TOKEN' || result === 'USED_TOKEN' ? result : 'ERROR';
  }

  private extractMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return fallback;
    }

    return typeof error.error.message === 'string' && error.error.message.trim() ? error.error.message : fallback;
  }
}
