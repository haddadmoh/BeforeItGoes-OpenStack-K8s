import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, DestroyRef, OnInit, ViewChild, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AccountType } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';
import { getTimeValueInMinutes } from '../../core/utils/opening-hours.util';
import { ExternalAuthOptionsComponent } from '../../shared/components/external-auth-options/external-auth-options.component';
import { ImageUploadFieldComponent } from '../../shared/components/image-upload-field/image-upload-field.component';
import { RecaptchaWidgetComponent } from '../../shared/components/recaptcha-widget/recaptcha-widget.component';

const PHONE_PATTERN = /^[+0-9()\-\s]{8,20}$/;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9\-\s]{3,12}$/;
const STRONG_PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

@Component({
  selector: 'app-sign-up',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    ExternalAuthOptionsComponent,
    RecaptchaWidgetComponent,
    ImageUploadFieldComponent,
  ],
  templateUrl: './sign-up.component.html',
  styleUrl: './sign-up.component.scss',
})
export class SignUpComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  @ViewChild(RecaptchaWidgetComponent) private readonly recaptchaWidget?: RecaptchaWidgetComponent;

  errorMessage = '';
  isSubmitting = false;
  isCaptchaLoading = true;
  recaptchaSiteKey = '';
  recaptchaToken = '';
  captchaMessage = '';
  photoMessage = '';
  selectedPhotoFile: File | null = null;
  selectedPhotoPreview = '';
  readonly accountTypes: Array<{ value: AccountType; label: string; description: string }> = [
    {
      value: 'CLIENT',
      label: 'Client',
      description: 'Create a clean personal account to browse vendors and manage your purchases.',
    },
    {
      value: 'VENDOR',
      label: 'Vendor',
      description: 'Set up a store profile with opening hours, description and a large storefront photo.',
    },
    {
      value: 'RECYCLE_PARTNER',
      label: 'Recycle Partner',
      description: 'Present your collection point details and availability in a professional public listing.',
    },
  ];

  readonly signUpForm = this.formBuilder.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(190)]],
      phone: ['', [Validators.pattern(PHONE_PATTERN)]],
      address: ['', [Validators.maxLength(255)]],
      city: ['', [Validators.maxLength(120)]],
      postalCode: ['', [Validators.pattern(POSTAL_CODE_PATTERN)]],
      role: ['CLIENT' as AccountType, [Validators.required]],
      openingTime: ['', [Validators.pattern(TIME_PATTERN)]],
      closingTime: ['', [Validators.pattern(TIME_PATTERN)]],
      description: ['', [Validators.maxLength(1500)]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(STRONG_PASSWORD_PATTERN)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [this.matchPasswordsValidator(), this.businessHoursValidator()] },
  );

  constructor() {
    this.destroyRef.onDestroy(() => this.revokePreviewUrl());
  }

  ngOnInit(): void {
    this.authService.getRecaptchaConfig().subscribe({
      next: (response) => {
        this.recaptchaSiteKey = response.siteKey?.trim() ?? '';
        this.isCaptchaLoading = false;
        if (!this.recaptchaSiteKey) {
          this.captchaMessage = 'Captcha is temporarily unavailable. Please try again later.';
        }
      },
      error: () => {
        this.isCaptchaLoading = false;
        this.captchaMessage = 'Captcha is temporarily unavailable. Please try again later.';
      },
    });

    this.signUpForm.controls.role.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((role) => {
      if (role !== 'VENDOR') {
        this.clearPhotoSelection();
      }

      if (role === 'CLIENT') {
        this.signUpForm.patchValue(
          {
            openingTime: '',
            closingTime: '',
            description: '',
          },
          { emitEvent: false },
        );
      }

      this.signUpForm.updateValueAndValidity({ emitEvent: false });
    });
  }

  get selectedRole(): AccountType {
    return (this.signUpForm.controls.role.value as AccountType) || 'CLIENT';
  }

  get isVendor(): boolean {
    return this.selectedRole === 'VENDOR';
  }

  get isRecyclePartner(): boolean {
    return this.selectedRole === 'RECYCLE_PARTNER';
  }

  get showBusinessFields(): boolean {
    return this.isVendor || this.isRecyclePartner;
  }

  submit(): void {
    if (this.signUpForm.invalid) {
      this.signUpForm.markAllAsTouched();
      return;
    }

    if (!this.recaptchaToken) {
      this.captchaMessage = 'Please verify you are not a robot.';
      return;
    }

    this.errorMessage = '';
    this.captchaMessage = '';
    this.isSubmitting = true;

    this.authService
      .signUpWithFile(
        {
          fullName: (this.signUpForm.controls.fullName.value ?? '').trim(),
          email: (this.signUpForm.controls.email.value ?? '').trim(),
          phone: this.normalizeNullable(this.signUpForm.controls.phone.value),
          address: this.normalizeNullable(this.signUpForm.controls.address.value),
          city: this.normalizeNullable(this.signUpForm.controls.city.value),
          postalCode: this.normalizeNullable(this.signUpForm.controls.postalCode.value),
          openingTime: this.showBusinessFields ? this.normalizeNullable(this.signUpForm.controls.openingTime.value) : null,
          closingTime: this.showBusinessFields ? this.normalizeNullable(this.signUpForm.controls.closingTime.value) : null,
          description: this.showBusinessFields ? this.normalizeNullable(this.signUpForm.controls.description.value) : null,
          recaptchaToken: this.recaptchaToken,
          role: this.selectedRole,
          password: this.signUpForm.controls.password.value ?? '',
          confirmPassword: this.signUpForm.controls.confirmPassword.value ?? '',
        },
        this.isVendor ? this.selectedPhotoFile : null,
      )
      .subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.signUpForm.reset({ role: 'CLIENT' });
          this.resetCaptcha();
          this.clearPhotoSelection();
          void this.router.navigate(['/sign-in'], {
            queryParams: {
              reason: 'pending-verification',
              message: response.message,
            },
          });
        },
        error: (error) => {
          this.isSubmitting = false;
          this.resetCaptcha();
          this.errorMessage = this.extractErrorMessage(error, 'Unable to create your account right now.');
        },
      });
  }

  handleCaptchaToken(token: string): void {
    this.recaptchaToken = token;
    this.captchaMessage = token ? '' : 'Please verify you are not a robot.';
  }

  handlePhotoSelection(file: File | null): void {
    if (!file) {
      this.clearPhotoSelection();
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      this.photoMessage = 'Please choose a JPG, PNG or WEBP image.';
      this.selectedPhotoFile = null;
      return;
    }

    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      this.photoMessage = 'The image is too large. The maximum allowed size is 5 MB.';
      this.selectedPhotoFile = null;
      return;
    }

    this.photoMessage = '';
    this.selectedPhotoFile = file;
    this.updatePreviewUrl(file);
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

  private businessHoursValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const role = control.get('role')?.value as AccountType | null;
      if (role !== 'VENDOR' && role !== 'RECYCLE_PARTNER') {
        return null;
      }

      const openingTime = control.get('openingTime')?.value as string | null;
      const closingTime = control.get('closingTime')?.value as string | null;

      if (!openingTime || !closingTime) {
        return { businessHoursRequired: true };
      }

      const openingMinutes = getTimeValueInMinutes(openingTime);
      const closingMinutes = getTimeValueInMinutes(closingTime);
      if (openingMinutes === null || closingMinutes === null || closingMinutes <= openingMinutes) {
        return { invalidBusinessHours: true };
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
      const firstMessage = Object.values(error.error.fields).find((value): value is string => typeof value === 'string');
      if (firstMessage) {
        return firstMessage;
      }
    }

    return fallback;
  }

  private resetCaptcha(): void {
    this.recaptchaToken = '';
    this.recaptchaWidget?.reset();
  }

  private clearPhotoSelection(): void {
    this.selectedPhotoFile = null;
    this.photoMessage = '';
    this.revokePreviewUrl();
    this.selectedPhotoPreview = '';
  }

  private updatePreviewUrl(file: File): void {
    this.revokePreviewUrl();
    this.selectedPhotoPreview = URL.createObjectURL(file);
  }

  private revokePreviewUrl(): void {
    if (this.selectedPhotoPreview.startsWith('blob:')) {
      URL.revokeObjectURL(this.selectedPhotoPreview);
    }
  }
}
