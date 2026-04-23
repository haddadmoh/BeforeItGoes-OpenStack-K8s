import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'app-forgot-password',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss',
})
export class ForgotPasswordComponent implements OnInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly translationService = inject(TranslationService);

  infoMessage = '';
  errorMessage = '';
  isSubmitting = false;

  readonly forgotPasswordForm = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
  });

  ngOnInit(): void {
    this.translatePage();
  }

  submit(): void {
    if (this.forgotPasswordForm.invalid) {
      this.forgotPasswordForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';
    this.infoMessage = '';

    this.authService
      .requestPasswordReset({
        email: (this.forgotPasswordForm.controls.email.value ?? '').trim(),
      })
      .subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.infoMessage = response.message;
        },
        error: (error) => {
          this.isSubmitting = false;
          this.errorMessage = this.extractErrorMessage(
            error,
            'Unable to process your request right now. Please try again in a moment.',
          );
        },
      });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return fallback;
    }

    return typeof error.error.message === 'string' && error.error.message.trim() ? error.error.message : fallback;
  }

  private translatePage(): void {
    globalThis.setTimeout(() => this.translationService.translatePage(this.host.nativeElement), 200);
  }
}
