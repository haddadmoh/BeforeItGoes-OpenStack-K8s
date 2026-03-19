import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { ExternalAuthOptionsComponent } from '../../shared/components/external-auth-options/external-auth-options.component';

const PHONE_PATTERN = /^[+0-9()\-\s]{8,20}$/;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9\-\s]{3,12}$/;
const STRONG_PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;

@Component({
  selector: 'app-sign-up',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, ExternalAuthOptionsComponent],
  templateUrl: './sign-up.component.html',
  styleUrl: './sign-up.component.scss',
})
export class SignUpComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  errorMessage = '';
  isSubmitting = false;

  readonly signUpForm = this.formBuilder.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(190)]],
      phone: ['', [Validators.pattern(PHONE_PATTERN)]],
      address: ['', [Validators.maxLength(255)]],
      city: ['', [Validators.maxLength(120)]],
      postalCode: ['', [Validators.pattern(POSTAL_CODE_PATTERN)]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(STRONG_PASSWORD_PATTERN)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [this.matchPasswordsValidator()] },
  );

  submit(): void {
    if (this.signUpForm.invalid) {
      this.signUpForm.markAllAsTouched();
      return;
    }

    this.errorMessage = '';
    this.isSubmitting = true;

    this.authService
      .signUp({
        fullName: (this.signUpForm.controls.fullName.value ?? '').trim(),
        email: (this.signUpForm.controls.email.value ?? '').trim(),
        phone: this.normalizeNullable(this.signUpForm.controls.phone.value),
        address: this.normalizeNullable(this.signUpForm.controls.address.value),
        city: this.normalizeNullable(this.signUpForm.controls.city.value),
        postalCode: this.normalizeNullable(this.signUpForm.controls.postalCode.value),
        password: this.signUpForm.controls.password.value ?? '',
        confirmPassword: this.signUpForm.controls.confirmPassword.value ?? '',
      })
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          void this.router.navigate(['/profile']);
        },
        error: (error) => {
          this.isSubmitting = false;
          this.errorMessage = this.extractErrorMessage(error, 'Unable to create your account right now.');
        },
      });
  }

  private matchPasswordsValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const password = control.get('password')?.value;
      const confirmPassword = control.get('confirmPassword')?.value;

      if (!password || !confirmPassword) {
        return null;
      }

      return password === confirmPassword ? null : { passwordMismatch: true };
    };
  }

  private normalizeNullable(value: string | null | undefined): string | null {
    const trimmed = (value ?? '').trim();
    return trimmed ? trimmed : null;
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
}
