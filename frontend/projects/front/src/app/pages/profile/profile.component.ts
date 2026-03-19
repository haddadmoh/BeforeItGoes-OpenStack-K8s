import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';

import { LinkedAuthProviderDto } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';

const PHONE_PATTERN = /^[+0-9()\-\s]{8,20}$/;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9\-\s]{3,12}$/;
const STRONG_PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;

@Component({
  selector: 'app-profile',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  isLoading = true;
  isSavingProfile = false;
  isChangingPassword = false;
  isDeactivating = false;
  errorMessage = '';
  successMessage = '';
  hasLocalPassword = true;
  linkedProviders: LinkedAuthProviderDto[] = [];
  private initialProfileValue = '';

  readonly profileForm = this.formBuilder.group({
    fullName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(190)]],
    phone: ['', [Validators.pattern(PHONE_PATTERN)]],
    address: ['', [Validators.maxLength(255)]],
    city: ['', [Validators.maxLength(120)]],
    postalCode: ['', [Validators.pattern(POSTAL_CODE_PATTERN)]],
  });

  readonly passwordForm = this.formBuilder.group(
    {
      oldPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8), Validators.pattern(STRONG_PASSWORD_PATTERN)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [this.passwordRulesValidator()] },
  );

  ngOnInit(): void {
    this.loadProfile();
  }

  submitProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    if (!this.hasProfileChanged()) {
      this.successMessage = 'No profile changes to save.';
      this.errorMessage = '';
      return;
    }

    this.isSavingProfile = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.authService
      .updateProfile({
        fullName: (this.profileForm.controls.fullName.value ?? '').trim(),
        email: (this.profileForm.controls.email.value ?? '').trim(),
        phone: this.normalizeNullable(this.profileForm.controls.phone.value),
        address: this.normalizeNullable(this.profileForm.controls.address.value),
        city: this.normalizeNullable(this.profileForm.controls.city.value),
        postalCode: this.normalizeNullable(this.profileForm.controls.postalCode.value),
      })
      .subscribe({
        next: () => {
          this.isSavingProfile = false;
          this.successMessage = 'Profile updated successfully.';
          this.captureProfileSnapshot();
        },
        error: (error) => {
          this.isSavingProfile = false;
          this.errorMessage = this.extractErrorMessage(error, 'Unable to update your profile.');
        },
      });
  }

  submitPasswordChange(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.isChangingPassword = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.authService
      .changePassword({
        oldPassword: this.passwordForm.controls.oldPassword.value ?? '',
        newPassword: this.passwordForm.controls.newPassword.value ?? '',
        confirmPassword: this.passwordForm.controls.confirmPassword.value ?? '',
      })
      .subscribe({
        next: (response) => {
          this.isChangingPassword = false;
          this.successMessage = response.message;
          this.passwordForm.reset();
        },
        error: (error) => {
          this.isChangingPassword = false;
          this.errorMessage = this.extractErrorMessage(error, 'Unable to update your password.');
        },
      });
  }

  deactivateAccount(): void {
    const confirmed = window.confirm('Block your own account and end the current session?');
    if (!confirmed) {
      return;
    }

    this.isDeactivating = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.authService.deactivateAccount().subscribe({
      next: () => {
        this.isDeactivating = false;
        this.authService.forceLogout();
        void this.router.navigate(['/sign-in'], {
          queryParams: { reason: 'deactivated' },
        });
      },
      error: (error) => {
        this.isDeactivating = false;
        this.errorMessage = this.extractErrorMessage(error, 'Unable to deactivate your account.');
      },
    });
  }

  private loadProfile(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.authService.getProfile().subscribe({
      next: (profile) => {
        this.hasLocalPassword = profile.hasLocalPassword;
        this.linkedProviders = profile.linkedProviders ?? [];
        this.profileForm.reset({
          fullName: profile.fullName,
          email: profile.email,
          phone: profile.phone ?? '',
          address: profile.address ?? '',
          city: profile.city ?? '',
          postalCode: profile.postalCode ?? '',
        });
        this.captureProfileSnapshot();
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = this.extractErrorMessage(error, 'Unable to load your profile.');
      },
    });
  }

  private captureProfileSnapshot(): void {
    this.initialProfileValue = JSON.stringify(this.profileForm.getRawValue());
  }

  private hasProfileChanged(): boolean {
    return JSON.stringify(this.profileForm.getRawValue()) !== this.initialProfileValue;
  }

  private passwordRulesValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const oldPassword = control.get('oldPassword')?.value;
      const newPassword = control.get('newPassword')?.value;
      const confirmPassword = control.get('confirmPassword')?.value;

      if (!newPassword && !confirmPassword && !oldPassword) {
        return null;
      }

      if (newPassword && oldPassword && newPassword === oldPassword) {
        return { samePassword: true };
      }

      if (newPassword && confirmPassword && newPassword !== confirmPassword) {
        return { passwordMismatch: true };
      }

      return null;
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
      const messages = Object.values(error.error.fields).filter((value): value is string => typeof value === 'string');
      if (messages.length > 0) {
        return messages.join(' ');
      }
    }

    return fallback;
  }
}
