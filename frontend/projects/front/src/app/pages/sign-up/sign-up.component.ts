import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, DestroyRef, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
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
import { ReverseGeocodeResult } from '../../core/services/location-search.service';
import { TranslationService } from '../../core/services/translation.service';
import { getTimeValueInMinutes } from '../../core/utils/opening-hours.util';
import { ExternalAuthOptionsComponent } from '../../shared/components/external-auth-options/external-auth-options.component';
import { ImageUploadFieldComponent } from '../../shared/components/image-upload-field/image-upload-field.component';
import { LocationMapModalComponent } from '../../shared/components/location-map-modal/location-map-modal.component';
import { AutocompleteInputComponent } from '../../shared/components/autocomplete-input/autocomplete-input.component';
import { RecaptchaWidgetComponent } from '../../shared/components/recaptcha-widget/recaptcha-widget.component';

const PHONE_PATTERN = /^[+0-9()\-\s]{8,20}$/;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9\-\s]{3,12}$/;
const STRONG_PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;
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
    AutocompleteInputComponent,
    LocationMapModalComponent,
  ],
  templateUrl: './sign-up.component.html',
  styleUrl: './sign-up.component.scss',
})
export class SignUpComponent implements OnInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly translationService = inject(TranslationService);

  @ViewChild(RecaptchaWidgetComponent) private readonly recaptchaWidget?: RecaptchaWidgetComponent;

  currentStep = 1;
  errorMessage = '';
  isSubmitting = false;
  isCaptchaLoading = true;
  recaptchaSiteKey = '';
  recaptchaToken = '';
  captchaMessage = '';
  photoMessage = '';
  selectedPhotoFile: File | null = null;
  selectedPhotoPreview = '';
  isLocationMapOpen = false;
  selectedLocationMessage = '';

  readonly accountTypes: Array<{ value: AccountType; label: string; description: string }> = [
    {
      value: 'CLIENT',
      label: 'Client',
      description: 'Browse vendors, follow your account and manage your activity with a lighter setup.',
    },
    {
      value: 'VENDOR',
      label: 'Vendor',
      description: 'Create a polished store profile with hours, description and a strong business image.',
    },
    {
      value: 'RECYCLE_PARTNER',
      label: 'Recycle Partner',
      description: 'Present your recycling point clearly with opening hours, details and a facility image.',
    },
  ];

  readonly totalSteps = 5;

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
    this.translatePage();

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
      if (!this.requiresBusinessImage) {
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

  private translatePage(): void {
    globalThis.setTimeout(() => this.translationService.translatePage(this.host.nativeElement), 200);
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

  get requiresBusinessImage(): boolean {
    return this.showBusinessFields;
  }

  get progressWidth(): string {
    return `${(this.currentStep / this.totalSteps) * 100}%`;
  }

  get progressPercentage(): number {
    return Math.round((this.currentStep / this.totalSteps) * 100);
  }

  get stepTitle(): string {
    switch (this.currentStep) {
      case 1:
        return 'Choose your role';
      case 2:
        return 'Add your personal details';
      case 3:
        return 'Secure your account';
      case 4:
        return this.showBusinessFields ? 'Complete your public profile' : 'Review your role setup';
      case 5:
        return 'Review and submit';
      default:
        return 'Create your account';
    }
  }

  get stepDescription(): string {
    switch (this.currentStep) {
      case 1:
        return 'Start by choosing the experience that matches how you will use BeforeItGoes.';
      case 2:
        return 'Add the personal and location details that will be linked to your account.';
      case 3:
        return 'Create a strong password to protect your BeforeItGoes access.';
      case 4:
        return this.showBusinessFields
          ? 'Add the public business information people will see on your profile.'
          : 'Clients can continue without any extra business configuration.';
      case 5:
        return 'Review your details, complete captcha and submit your account creation request.';
      default:
        return 'Create your BeforeItGoes account.';
    }
  }

  get rolePanelTitle(): string {
    if (this.isVendor) {
      return 'Vendor store details';
    }

    if (this.isRecyclePartner) {
      return 'Recycle partner details';
    }

    return 'Client details';
  }

  get rolePanelCopy(): string {
    if (this.isVendor) {
      return 'Keep your store card clear with accurate hours, a short description and a solid storefront image.';
    }

    if (this.isRecyclePartner) {
      return 'Show where your recycling point is, when it is open, and add a clean facility image.';
    }

    return 'A compact location section is enough for a clean client onboarding experience.';
  }

  get workflowStepLabels(): string[] {
    return ['Role', 'Details', 'Security', this.showBusinessFields ? 'Profile' : 'Review', 'Submit'];
  }

  get isFirstStep(): boolean {
    return this.currentStep === 1;
  }

  get isLastStep(): boolean {
    return this.currentStep === this.totalSteps;
  }

  get nextButtonLabel(): string {
    switch (this.currentStep) {
      case 1:
        return 'Continue to Details';
      case 2:
        return 'Continue to Security';
      case 3:
        return this.showBusinessFields ? 'Continue to Profile' : 'Continue to Review';
      case 4:
        return 'Continue to Submit';
      default:
        return 'Continue';
    }
  }

  get canContinueToNextStep(): boolean {
    return this.isCurrentStepValid();
  }

  get passwordStrengthScore(): number {
    const password = this.signUpForm.controls.password.value ?? '';
    if (!password) {
      return 0;
    }

    let score = 0;
    if (password.length >= 8) {
      score += 1;
    }
    if (/[a-z]/.test(password)) {
      score += 1;
    }
    if (/[A-Z]/.test(password)) {
      score += 1;
    }
    if (/\d/.test(password)) {
      score += 1;
    }
    if (/[^A-Za-z0-9]/.test(password)) {
      score += 1;
    }

    return score;
  }

  get passwordStrengthLabel(): 'Weak' | 'Medium' | 'Strong' {
    if (this.passwordStrengthScore >= 5) {
      return 'Strong';
    }

    if (this.passwordStrengthScore >= 3) {
      return 'Medium';
    }

    return 'Weak';
  }

  get passwordStrengthWidth(): string {
    return `${(this.passwordStrengthScore / 5) * 100}%`;
  }

  get passwordStrengthClass(): string {
    switch (this.passwordStrengthLabel) {
      case 'Strong':
        return 'is-strong';
      case 'Medium':
        return 'is-medium';
      default:
        return 'is-weak';
    }
  }

  get passwordChecks(): Array<{ label: string; met: boolean }> {
    const password = this.signUpForm.controls.password.value ?? '';

    return [
      { label: 'At least 8 characters', met: password.length >= 8 },
      { label: 'One uppercase letter', met: /[A-Z]/.test(password) },
      { label: 'One number', met: /\d/.test(password) },
      { label: 'One special character', met: /[^A-Za-z0-9]/.test(password) },
    ];
  }

  get summaryRoleLabel(): string {
    return this.accountTypes.find((accountType) => accountType.value === this.selectedRole)?.label ?? 'Client';
  }

  get summaryLocationLabel(): string {
    const parts = [
      this.normalizeNullable(this.signUpForm.controls.city.value),
      this.normalizeNullable(this.signUpForm.controls.address.value),
      this.normalizeNullable(this.signUpForm.controls.postalCode.value),
    ].filter((value): value is string => !!value);

    return parts.length ? parts.join(', ') : 'No location details added yet.';
  }

  get summaryHoursLabel(): string {
    if (!this.showBusinessFields) {
      return 'No business hours required for this role.';
    }

    const openingTime = this.normalizeNullable(this.signUpForm.controls.openingTime.value);
    const closingTime = this.normalizeNullable(this.signUpForm.controls.closingTime.value);
    if (!openingTime || !closingTime) {
      return 'Business hours are still incomplete.';
    }

    return `${openingTime} - ${closingTime}`;
  }

  get summaryDescriptionLabel(): string {
    const description = this.normalizeNullable(this.signUpForm.controls.description.value);
    return description || 'No description added.';
  }

  get summaryPhotoLabel(): string {
    if (!this.requiresBusinessImage) {
      return 'No business image required.';
    }

    return this.selectedPhotoFile?.name ?? 'No image selected yet.';
  }

  get photoLabel(): string {
    return this.isVendor ? 'Store Image' : 'Facility Image';
  }

  get photoHint(): string {
    return this.isVendor
      ? 'Add a JPG, PNG or WEBP image to represent your storefront.'
      : 'Add a JPG, PNG or WEBP image to represent your recycling facility.';
  }

  get photoEmptyTitle(): string {
    return this.isVendor ? 'Drop your store image here' : 'Drop your facility image here';
  }

  get photoPreviewAlt(): string {
    return this.isVendor ? 'Vendor store preview' : 'Recycle partner facility preview';
  }

  get photoButtonLabel(): string {
    return this.isVendor ? 'Choose store image' : 'Choose facility image';
  }

  openLocationMap(): void {
    this.isLocationMapOpen = true;
  }

  closeLocationMap(): void {
    this.isLocationMapOpen = false;
  }

  applySelectedLocation(location: ReverseGeocodeResult): void {
    this.signUpForm.patchValue({
      city: location.city,
      postalCode: location.postalCode,
      address: location.address,
    });
    this.signUpForm.controls.city.markAsDirty();
    this.signUpForm.controls.postalCode.markAsDirty();
    this.signUpForm.controls.address.markAsDirty();
    this.selectedLocationMessage = `Location selected: ${location.city || location.displayName}`;
    this.isLocationMapOpen = false;
  }

  nextStep(): void {
    if (!this.isCurrentStepValid()) {
      this.markCurrentStepTouched();
      return;
    }

    this.currentStep = Math.min(this.currentStep + 1, this.totalSteps);
  }

  previousStep(): void {
    this.currentStep = Math.max(this.currentStep - 1, 1);
  }

  submit(): void {
    if (this.currentStep !== this.totalSteps) {
      this.nextStep();
      return;
    }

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

    const email = (this.signUpForm.controls.email.value ?? '').trim();

    this.authService
      .signUpWithFile(
        {
          fullName: (this.signUpForm.controls.fullName.value ?? '').trim(),
          email,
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
        this.requiresBusinessImage ? this.selectedPhotoFile : null,
      )
      .subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.signUpForm.reset({ role: 'CLIENT' });
          this.currentStep = 1;
          this.selectedLocationMessage = '';
          this.resetCaptcha();
          this.clearPhotoSelection();
          void this.router.navigate(['/auth/verify-email'], {
            queryParams: {
              email,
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

  shouldShowControlError(controlName: keyof typeof this.signUpForm.controls): boolean {
    const control = this.signUpForm.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  private isCurrentStepValid(): boolean {
    switch (this.currentStep) {
      case 1:
        return this.signUpForm.controls.role.valid;
      case 2:
        return [
          this.signUpForm.controls.fullName,
          this.signUpForm.controls.email,
          this.signUpForm.controls.phone,
          this.signUpForm.controls.city,
          this.signUpForm.controls.address,
          this.signUpForm.controls.postalCode,
        ].every((control) => control.valid);
      case 3:
        return (
          this.signUpForm.controls.password.valid &&
          this.signUpForm.controls.confirmPassword.valid &&
          !this.signUpForm.hasError('passwordMismatch')
        );
      case 4:
        if (!this.showBusinessFields) {
          return true;
        }

        return (
          this.signUpForm.controls.openingTime.valid &&
          this.signUpForm.controls.closingTime.valid &&
          this.signUpForm.controls.description.valid &&
          !this.signUpForm.hasError('businessHoursRequired') &&
          !this.signUpForm.hasError('invalidBusinessHours')
        );
      case 5:
        return this.signUpForm.valid;
      default:
        return false;
    }
  }

  private markCurrentStepTouched(): void {
    switch (this.currentStep) {
      case 1:
        this.signUpForm.controls.role.markAsTouched();
        break;
      case 2:
        this.signUpForm.controls.fullName.markAsTouched();
        this.signUpForm.controls.email.markAsTouched();
        this.signUpForm.controls.phone.markAsTouched();
        this.signUpForm.controls.city.markAsTouched();
        this.signUpForm.controls.address.markAsTouched();
        this.signUpForm.controls.postalCode.markAsTouched();
        break;
      case 3:
        this.signUpForm.controls.password.markAsTouched();
        this.signUpForm.controls.confirmPassword.markAsTouched();
        break;
      case 4:
        this.signUpForm.controls.openingTime.markAsTouched();
        this.signUpForm.controls.closingTime.markAsTouched();
        this.signUpForm.controls.description.markAsTouched();
        break;
      default:
        this.signUpForm.markAllAsTouched();
        break;
    }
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
