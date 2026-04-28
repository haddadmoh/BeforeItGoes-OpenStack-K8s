import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { TranslationService } from '../../core/services/translation.service';
import { ExternalAuthOptionsComponent } from '../../shared/components/external-auth-options/external-auth-options.component';
import { FaceCaptureComponent } from '../../shared/components/face-capture/face-capture.component';

@Component({
  selector: 'app-sign-in',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, ExternalAuthOptionsComponent, FaceCaptureComponent],
  templateUrl: './sign-in.component.html',
  styleUrl: './sign-in.component.scss',
})
export class SignInComponent implements OnInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly translationService = inject(TranslationService);

  infoMessage = '';
  errorMessage = '';
  isSubmitting = false;
  mode: 'password' | 'face-id' = 'password';
  isFaceIdSubmitting = false;
  faceIdErrorMessage = '';

  readonly signInForm = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
    rememberAccount: [true],
  });

  readonly faceIdForm = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
  });

  ngOnInit(): void {
    this.translatePage();

    const reason = this.route.snapshot.queryParamMap.get('reason');
    const message = this.route.snapshot.queryParamMap.get('message');

    if (reason === 'expired') {
      this.infoMessage = 'Your session expired. Please sign in again.';
    } else if (reason === 'blocked') {
      this.infoMessage = 'Your account is blocked. Please contact an administrator.';
    } else if (reason === 'deactivated') {
      this.infoMessage = 'Your account has been deactivated successfully.';
    } else if (reason === 'pending-verification') {
      this.infoMessage = message?.trim() || 'Your account has been created. Please check your email to confirm it before signing in.';
    } else if (reason === 'verified') {
      this.infoMessage = message?.trim() || 'Your email has been verified. You can now sign in.';
    } else if (reason === 'password-reset') {
      this.infoMessage = message?.trim() || 'Your password has been updated. Please sign in with your new password.';
    } else if (reason === 'auth') {
      this.infoMessage = 'Please sign in to continue.';
    } else if (reason === 'external') {
      this.errorMessage = message?.trim() || 'The external authentication flow could not be completed.';
    }

    const rememberedEmail = this.route.snapshot.queryParamMap.get('email');
    if (rememberedEmail) {
      this.signInForm.patchValue({ email: rememberedEmail });
      this.faceIdForm.patchValue({ email: rememberedEmail });
    }
  }

  private translatePage(): void {
    globalThis.setTimeout(() => this.translationService.translatePage(this.host.nativeElement), 200);
  }

  openFaceIdMode(): void {
    this.faceIdErrorMessage = '';
    this.faceIdForm.reset();
    this.mode = 'face-id';
  }

  closeFaceIdMode(): void {
    this.mode = 'password';
    this.faceIdErrorMessage = '';
    this.isFaceIdSubmitting = false;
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
      }, this.signInForm.controls.rememberAccount.value === true)
      .subscribe({
        next: (response) => {
          this.isSubmitting = false;

          if (response.role === 'ADMIN') {
            this.authService.redirectToAdminPortal(response.token);
            return;
          }

          const redirectTo = this.route.snapshot.queryParamMap.get('redirectTo') || '/profile';
          void this.router.navigateByUrl(redirectTo);
        },
        error: (error) => {
          this.isSubmitting = false;
          this.errorMessage = this.extractErrorMessage(error, 'Unable to sign in with the provided credentials.');
        },
      });
  }

  submitFaceId(imageBase64: string): void {
    if (this.faceIdForm.invalid) {
      this.faceIdForm.markAllAsTouched();
      return;
    }

    const email = (this.faceIdForm.controls.email.value ?? '').trim();

    this.isFaceIdSubmitting = true;
    this.faceIdErrorMessage = '';

    this.authService
      .verifyFaceId({
        email,
        imageBase64,
      })
      .subscribe({
        next: (response) => {
          this.isFaceIdSubmitting = false;

          if (response.role === 'ADMIN') {
            this.authService.redirectToAdminPortal(response.token);
            return;
          }

          const redirectTo = this.route.snapshot.queryParamMap.get('redirectTo') || '/profile';
          void this.router.navigateByUrl(redirectTo);
        },
        error: (error) => {
          this.isFaceIdSubmitting = false;
          this.faceIdErrorMessage = this.extractErrorMessage(error, 'Unable to complete Face ID sign-in right now.');
        },
      });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return fallback;
    }

    if (typeof error.error.message === 'string' && error.error.message.trim()) {
      return error.error.message;
    }

    if (error.error.fields && typeof error.error.fields === 'object') {
      const firstMessage = Object.values(error.error.fields).find((value): value is string => typeof value === 'string');
      if (firstMessage) {
        return firstMessage;
      }
    }

    return fallback;
  }

  get isFaceIdMode(): boolean {
    return this.mode === 'face-id';
  }
}
