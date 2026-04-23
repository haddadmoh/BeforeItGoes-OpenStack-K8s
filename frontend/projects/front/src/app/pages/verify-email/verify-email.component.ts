import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { EmailVerificationResult } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';
import { TranslationService } from '../../core/services/translation.service';

type VerificationViewState = 'FORM' | 'SUCCESS' | EmailVerificationResult | 'ERROR';

@Component({
  selector: 'app-verify-email',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './verify-email.component.html',
  styleUrl: './verify-email.component.scss',
})
export class VerifyEmailComponent implements OnInit, OnDestroy {
  @ViewChild('codeInput') private readonly codeInput?: ElementRef<HTMLInputElement>;

  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly translationService = inject(TranslationService);

  state: VerificationViewState = 'FORM';
  infoMessage = '';
  errorMessage = '';
  isSubmitting = false;
  isResending = false;
  resendCountdown = 0;
  private countdownTimer: ReturnType<typeof setInterval> | null = null;

  readonly verifyForm = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  ngOnInit(): void {
    this.translatePage();

    const email = this.route.snapshot.queryParamMap.get('email')?.trim();
    const message = this.route.snapshot.queryParamMap.get('message')?.trim();

    if (email) {
      this.verifyForm.patchValue({ email });
    }

    this.infoMessage = message || 'Enter the 6-digit code we sent to your email address.';
    this.startResendCountdown(60);
  }

  ngOnDestroy(): void {
    this.clearCountdown();
  }

  private translatePage(): void {
    globalThis.setTimeout(() => this.translationService.translatePage(this.host.nativeElement), 200);
  }

  submit(): void {
    if (this.verifyForm.invalid) {
      this.verifyForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    this.authService
      .verifyEmailCode({
        email: (this.verifyForm.controls.email.value ?? '').trim(),
        code: (this.verifyForm.controls.code.value ?? '').trim(),
      })
      .subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.state = response.result === 'VERIFIED_BLOCKED' ? 'VERIFIED_BLOCKED' : 'SUCCESS';
          this.infoMessage = response.message;

          if (response.result === 'VERIFIED') {
            void this.router.navigate(['/sign-in'], {
              queryParams: {
                reason: 'verified',
                message: response.message,
              },
            });
          }
        },
        error: (error) => {
          this.isSubmitting = false;
          const result = this.extractResult(error);
          this.state = result;
          this.errorMessage = this.extractMessage(
            error,
            result === 'EXPIRED_CODE'
              ? 'This verification code has expired. Please request a new one.'
              : 'The verification code you entered is invalid.',
          );
          this.focusCodeField();
        },
      });
  }

  resendCode(): void {
    if (this.resendCountdown > 0 || this.isResending) {
      return;
    }

    const email = (this.verifyForm.controls.email.value ?? '').trim();
    if (!email) {
      this.verifyForm.controls.email.markAsTouched();
      return;
    }

    this.isResending = true;
    this.errorMessage = '';

    this.authService.resendVerificationCode({ email }).subscribe({
      next: (response) => {
        this.isResending = false;
        this.infoMessage = response.message;
        this.startResendCountdown(60);
      },
      error: (error) => {
        this.isResending = false;
        this.errorMessage = this.extractMessage(error, 'Unable to resend the verification code right now.');
        this.startResendCountdown(60);
        this.focusCodeField();
      },
    });
  }

  get resendLabel(): string {
    if (this.isResending) {
      return 'Sending code...';
    }

    if (this.resendCountdown > 0) {
      return `Resend code in ${this.resendCountdown}s`;
    }

    return 'Resend code';
  }

  get showForm(): boolean {
    return this.state !== 'SUCCESS' && this.state !== 'ALREADY_VERIFIED' && this.state !== 'VERIFIED_BLOCKED';
  }

  handleCodeInput(): void {
    if (this.errorMessage) {
      this.errorMessage = '';
    }

    if (this.state === 'INVALID_CODE' || this.state === 'EXPIRED_CODE' || this.state === 'RESEND_COOLDOWN' || this.state === 'ERROR') {
      this.state = 'FORM';
    }
  }

  private extractResult(error: unknown): Exclude<VerificationViewState, 'FORM' | 'SUCCESS' | 'ERROR'> | 'ERROR' {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return 'ERROR';
    }

    const result = error.error.details?.result;
    return result === 'INVALID_CODE' ||
      result === 'EXPIRED_CODE' ||
      result === 'ALREADY_VERIFIED' ||
      result === 'RESEND_COOLDOWN'
      ? result
      : 'ERROR';
  }

  private extractMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return fallback;
    }

    return typeof error.error.message === 'string' && error.error.message.trim() ? error.error.message : fallback;
  }

  private startResendCountdown(seconds: number): void {
    this.clearCountdown();
    this.resendCountdown = seconds;
    this.countdownTimer = setInterval(() => {
      this.resendCountdown = Math.max(0, this.resendCountdown - 1);
      if (this.resendCountdown === 0) {
        this.clearCountdown();
      }
    }, 1000);
  }

  private clearCountdown(): void {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  }

  private focusCodeField(): void {
    setTimeout(() => {
      this.codeInput?.nativeElement.focus();
      this.codeInput?.nativeElement.select();
    });
  }
}
