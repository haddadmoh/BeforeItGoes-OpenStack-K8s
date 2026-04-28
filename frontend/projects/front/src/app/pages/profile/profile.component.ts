import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { RouterLink } from '@angular/router';

import { LinkedAuthProviderDto, UserProfileResponseDto, UserRole } from '../../core/models/auth.model';
import { AvatarConfig } from '../../core/models/avatar.model';
import { AuthService } from '../../core/services/auth.service';
import { AvatarService } from '../../core/services/avatar.service';
import { ReclamationService } from '../../core/services/reclamation.service';
import { TranslationService } from '../../core/services/translation.service';
import { formatOpeningRange, getTimeValueInMinutes } from '../../core/utils/opening-hours.util';
import { AvatarDisplayComponent } from '../../shared/components/avatar-display/avatar-display.component';
import { AutocompleteInputComponent } from '../../shared/components/autocomplete-input/autocomplete-input.component';
import { FaceCaptureComponent } from '../../shared/components/face-capture/face-capture.component';
import { ImageUploadFieldComponent } from '../../shared/components/image-upload-field/image-upload-field.component';
import { UiTranslatePipe } from '../../shared/pipes/ui-translate.pipe';

const PHONE_PATTERN = /^[+0-9()\-\s]{8,20}$/;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9\-\s]{3,12}$/;
const STRONG_PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

type ProfileMode = 'view' | 'edit' | 'password' | 'face';
type FaceStatusShape = Pick<UserProfileResponseDto, 'faceEnrolled' | 'faceEnrolledAt' | 'faceLastVerifiedAt' | 'faceDisabledAt'>;
type ProfileField = { label: string; value: string | null | undefined };
type RoleActionCard = { label: string; description: string; route?: string; adminPortal?: boolean; accent: string };

@Component({
  selector: 'app-profile',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ImageUploadFieldComponent,
    FaceCaptureComponent,
    AvatarDisplayComponent,
    AutocompleteInputComponent,
    UiTranslatePipe,
    RouterLink,
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent implements OnInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  readonly avatarService = inject(AvatarService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly translationService = inject(TranslationService);
  private readonly reclamationService = inject(ReclamationService);

  isLoading = true;
  isSavingProfile = false;
  isChangingPassword = false;
  isSavingFace = false;
  isDeactivating = false;
  errorMessage = '';
  successMessage = '';
  hasLocalPassword = true;
  linkedProviders: LinkedAuthProviderDto[] = [];
  viewMode: ProfileMode = 'view';
  profile: UserProfileResponseDto | null = null;
  photoMessage = '';
  selectedPhotoFile: File | null = null;
  selectedPhotoPreview = '';
  private initialProfileValue = '';
  reclamationSummaryCount = 0;
  isLoadingReclamationSummary = false;

  readonly profileForm = this.formBuilder.group({
    fullName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(190)]],
    phone: ['', [Validators.pattern(PHONE_PATTERN)]],
    address: ['', [Validators.maxLength(255)]],
    city: ['', [Validators.maxLength(120)]],
    postalCode: ['', [Validators.pattern(POSTAL_CODE_PATTERN)]],
    openingTime: ['', [Validators.pattern(TIME_PATTERN)]],
    closingTime: ['', [Validators.pattern(TIME_PATTERN)]],
    description: ['', [Validators.maxLength(1500)]],
    photoUrl: [''],
  }, { validators: [this.businessHoursValidator()] });

  readonly passwordForm = this.formBuilder.group(
    {
      oldPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8), Validators.pattern(STRONG_PASSWORD_PATTERN)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [this.passwordRulesValidator()] },
  );

  ngOnInit(): void {
    this.translatePage();

    this.route.data.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((data) => {
      const requestedMode = data['profileMode'] as ProfileMode | undefined;
      if (!requestedMode || !this.profile) {
        return;
      }

      this.activateMode(requestedMode);
    });

    this.loadProfile();
  }

  private translatePage(): void {
    globalThis.setTimeout(() => this.translationService.translatePage(this.host.nativeElement), 200);
  }

  get currentRole(): UserRole | null {
    return this.profile?.role ?? null;
  }

  get isClient(): boolean {
    return this.currentRole === 'CLIENT';
  }

  get isVendor(): boolean {
    return this.currentRole === 'VENDOR';
  }

  get isRecyclePartner(): boolean {
    return this.currentRole === 'RECYCLE_PARTNER';
  }

  get showReadOnlyView(): boolean {
    return this.viewMode === 'view';
  }

  get showEditForm(): boolean {
    return this.viewMode === 'edit';
  }

  get showPasswordForm(): boolean {
    return this.viewMode === 'password';
  }

  get showFaceForm(): boolean {
    return this.viewMode === 'face';
  }

  get showBusinessProfileFields(): boolean {
    return this.isVendor || this.isRecyclePartner;
  }

  get isAdmin(): boolean {
    return this.currentRole === 'ADMIN';
  }

  get profileTypeLabel(): string {
    if (this.isVendor) {
      return 'Vendor Store';
    }

    if (this.isRecyclePartner) {
      return 'Recycle Partner';
    }

    return 'Client Account';
  }

  get roleDescription(): string {
    if (this.isVendor) {
      return 'Your vendor profile is presented like a storefront, with a large image, store identity and operating details.';
    }

    if (this.isRecyclePartner) {
      return 'Your recycle partner profile highlights your collection point, opening hours and contact information in a dedicated format.';
    }

    return 'Your profile stays simple and readable, with actions separated from the account overview.';
  }

  get roleHeadline(): string {
    if (this.isAdmin) {
      return 'Administration cockpit';
    }

    if (this.isVendor) {
      return 'Vendor operations';
    }

    if (this.isRecyclePartner) {
      return 'Recycling partner workspace';
    }

    return 'Client activity hub';
  }

  get roleSummary(): string {
    if (this.isAdmin) {
      return 'Jump quickly into moderation, users and platform analytics from a profile view that keeps admin actions separate.';
    }

    if (this.isVendor) {
      return 'Manage food recovery flows: marketplace visibility, donations, weekly goals and waste declarations.';
    }

    if (this.isRecyclePartner) {
      return 'Focus on assigned lots, collections, treatment records and traceable recycling outcomes.';
    }

    return 'Find your support, marketplace and event actions without mixing them with account security.';
  }

  get roleActionCards(): RoleActionCard[] {
    if (this.isAdmin) {
      return [
        { label: 'Admin dashboard', description: 'Open the operational analytics workspace.', adminPortal: true, accent: 'primary' },
        { label: 'Manage claims', description: 'Review customer support and escalation queues.', adminPortal: true, accent: 'danger' },
        { label: 'Manage users', description: 'Audit users, roles and account status.', adminPortal: true, accent: 'gold' },
      ];
    }

    if (this.isVendor) {
      return [
        { label: 'Create donation', description: 'Redistribute eligible unsold food to associations.', route: '/donations', accent: 'primary' },
        { label: 'Declare waste lot', description: 'Send non-consumable stock into the recycling flow.', route: '/recyclage/declarer', accent: 'success' },
        { label: 'My waste lots', description: 'Track declared lots and treatment progress.', route: '/recyclage/mes-dechets', accent: 'gold' },
      ];
    }

    if (this.isRecyclePartner) {
      return [
        { label: 'Available waste', description: 'Review lots ready for partner assignment.', route: '/recyclage/available-waste', accent: 'primary' },
        { label: 'Assigned lots', description: 'Manage lots already taken in charge.', route: '/recyclage/dechets-assignes', accent: 'success' },
        { label: 'Collections', description: 'Track collection planning and completion.', route: '/recyclage/collectes', accent: 'gold' },
      ];
    }

    return [
      { label: 'Browse offers', description: 'Find discounted food offers nearby.', route: '/shop', accent: 'primary' },
      { label: 'Submit a claim', description: 'Open a support request for an order or offer.', route: '/reclamations', accent: 'danger' },
      { label: 'Events', description: 'Discover community food recovery events.', route: '/events', accent: 'gold' },
    ];
  }

  get heroThemeClass(): string {
    if (this.isVendor) {
      return 'profile-hero--vendor';
    }

    if (this.isRecyclePartner) {
      return 'profile-hero--partner';
    }

    return 'profile-hero--client';
  }

  get profileInitial(): string {
    const source = this.profile?.fullName?.trim();
    return source ? source.charAt(0).toUpperCase() : 'B';
  }

  get locationSummary(): string | null {
    if (!this.profile) {
      return null;
    }

    return [this.profile.address, this.profile.city, this.profile.postalCode].filter(Boolean).join(', ') || null;
  }

  get avatarConfig(): AvatarConfig {
    return this.avatarService.avatar();
  }

  get avatarFields(): ProfileField[] {
    return [
      { label: 'Fruit Type', value: this.formatAvatarLabel(this.avatarConfig.type) },
      { label: 'Eyes', value: this.formatAvatarLabel(this.avatarConfig.eyes) },
      { label: 'Accessory', value: this.formatAvatarLabel(this.avatarConfig.accessory) },
      { label: 'Animation', value: this.formatAvatarLabel(this.avatarConfig.animation) },
    ];
  }

  get overviewFields(): ProfileField[] {
    if (!this.profile) {
      return [];
    }

    if (this.isVendor) {
      return [
        { label: 'Store Name', value: this.profile.fullName },
        { label: 'Store Email', value: this.profile.email },
        { label: 'Phone', value: this.profile.phone },
        { label: 'Address', value: this.locationSummary },
      ];
    }

    if (this.isRecyclePartner) {
      return [
        { label: 'Partner Name', value: this.profile.fullName },
        { label: 'Contact Email', value: this.profile.email },
        { label: 'Phone', value: this.profile.phone },
        { label: 'Address', value: this.locationSummary },
      ];
    }

    return [
      { label: 'Full Name', value: this.profile.fullName },
      { label: 'Email', value: this.profile.email },
      { label: 'Phone', value: this.profile.phone },
      { label: 'Address', value: this.profile.address },
      { label: 'City', value: this.profile.city },
      { label: 'Postal Code', value: this.profile.postalCode },
    ];
  }

  get roleSpecificFields(): ProfileField[] {
    if (!this.profile) {
      return [];
    }

    if (this.isVendor) {
      return [
        { label: 'Opening Time', value: this.profile.openingTime },
        { label: 'Closing Time', value: this.profile.closingTime },
      ];
    }

    if (this.isRecyclePartner) {
      return [
        { label: 'Opening Time', value: this.profile.openingTime },
        { label: 'Closing Time', value: this.profile.closingTime },
      ];
    }

    return [];
  }

  get accountFields(): ProfileField[] {
    if (!this.profile) {
      return [];
    }

    return [
      { label: 'Role', value: this.profile.role.replace('_', ' ') },
      { label: 'Status', value: this.profile.status },
      { label: 'Member Since', value: this.formatDate(this.profile.createdAt) },
      { label: 'Last Login', value: this.formatDate(this.profile.lastLoginAt) },
      { label: 'Last Update', value: this.formatDate(this.profile.updatedAt) },
    ];
  }

  get editPhotoPreview(): string {
    return this.selectedPhotoPreview || this.profileForm.controls.photoUrl.value || '';
  }

  get formattedSchedule(): string | null {
    if (!this.profile || !this.showBusinessProfileFields) {
      return null;
    }

    return formatOpeningRange(this.profile.openingTime, this.profile.closingTime);
  }

  get hasFaceIdEnabled(): boolean {
    return Boolean(this.profile?.faceEnrolled);
  }

  get faceStatusLabel(): string {
    return this.hasFaceIdEnabled ? 'Enabled' : 'Not enabled';
  }

  get faceStatusDescription(): string {
    if (this.hasFaceIdEnabled) {
      return 'Face ID is ready for faster sign-in. You can update or remove it at any time.';
    }

    return 'Set up Face ID for faster access while keeping password sign-in available as a fallback.';
  }

  enterEditMode(): void {
    this.activateMode('edit');
  }

  enterPasswordMode(): void {
    this.activateMode('password');
  }

  enterFaceMode(): void {
    this.activateMode('face');
  }

  cancelCurrentMode(): void {
    if (this.profile) {
      this.syncProfileForm(this.profile);
      this.captureProfileSnapshot();
    }

    this.passwordForm.reset();
    this.errorMessage = '';
    this.successMessage = '';
    this.handlePhotoSelection(null);
    this.viewMode = 'view';
  }

  submitProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    if (!this.hasProfileChanged() && !this.selectedPhotoFile) {
      this.successMessage = 'No profile changes to save.';
      this.errorMessage = '';
      return;
    }

    this.isSavingProfile = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.authService
      .updateProfileWithFile(
        {
          fullName: (this.profileForm.controls.fullName.value ?? '').trim(),
          email: (this.profileForm.controls.email.value ?? '').trim(),
          phone: this.normalizeNullable(this.profileForm.controls.phone.value),
          address: this.normalizeNullable(this.profileForm.controls.address.value),
          city: this.normalizeNullable(this.profileForm.controls.city.value),
          postalCode: this.normalizeNullable(this.profileForm.controls.postalCode.value),
          openingTime: this.showBusinessProfileFields ? this.normalizeNullable(this.profileForm.controls.openingTime.value) : null,
          closingTime: this.showBusinessProfileFields ? this.normalizeNullable(this.profileForm.controls.closingTime.value) : null,
          description: this.showBusinessProfileFields ? this.normalizeNullable(this.profileForm.controls.description.value) : null,
          photoUrl: this.isVendor ? this.normalizeNullable(this.profileForm.controls.photoUrl.value) : null,
        },
        this.isVendor ? this.selectedPhotoFile : null,
      )
      .subscribe({
        next: (profile) => {
          this.isSavingProfile = false;
          this.profile = profile;
          this.hasLocalPassword = profile.hasLocalPassword;
          this.linkedProviders = profile.linkedProviders ?? [];
          this.syncProfileForm(profile);
          this.captureProfileSnapshot();
          this.handlePhotoSelection(null);
          this.successMessage = 'Profile updated successfully.';
          this.viewMode = 'view';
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
          this.viewMode = 'view';
        },
        error: (error) => {
          this.isChangingPassword = false;
          this.errorMessage = this.extractErrorMessage(error, 'Unable to update your password.');
        },
      });
  }

  submitFaceEnrollment(imageBase64: string): void {
    this.isSavingFace = true;
    this.errorMessage = '';
    this.successMessage = '';

    const request$ = this.hasFaceIdEnabled
      ? this.authService.reEnrollFaceId(imageBase64)
      : this.authService.enrollFaceId(imageBase64);

    request$.subscribe({
      next: (response) => {
        this.isSavingFace = false;
        this.applyFaceStatus(response);
        this.successMessage = response.message;
        this.viewMode = 'view';
      },
      error: (error) => {
        this.isSavingFace = false;
        this.errorMessage = this.extractErrorMessage(error, 'Unable to update Face ID right now.');
      },
    });
  }

  removeFaceId(): void {
    if (!this.hasFaceIdEnabled) {
      return;
    }

    const confirmed = window.confirm('Disable Face ID for this account? You will still be able to sign in with your password.');
    if (!confirmed) {
      return;
    }

    this.isSavingFace = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.authService.removeFaceId().subscribe({
      next: (response) => {
        this.isSavingFace = false;
        this.applyFaceStatus(response);
        this.successMessage = response.message;
        this.viewMode = 'view';
      },
      error: (error) => {
        this.isSavingFace = false;
        this.errorMessage = this.extractErrorMessage(error, 'Unable to remove Face ID right now.');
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

  goToAvatarSetup(): void {
    void this.router.navigate(['/avatar-setup']);
  }

  openAdminPortal(): void {
    this.authService.redirectToAdminPortal();
  }

  handlePhotoSelection(file: File | null): void {
    if (!this.isVendor) {
      this.selectedPhotoFile = null;
      this.selectedPhotoPreview = '';
      this.photoMessage = '';
      return;
    }

    if (!file) {
      this.selectedPhotoFile = null;
      this.photoMessage = '';
      this.setPreviewUrl(this.profileForm.controls.photoUrl.value ?? '');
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
    this.setPreviewUrl(URL.createObjectURL(file));
  }

  displayValue(value: string | null | undefined, fallback = 'Not provided yet'): string {
    const normalized = value?.trim();
    return normalized ? normalized : fallback;
  }

  formatAvatarLabel(value: string): string {
    return value
      .split('-')
      .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
      .join(' ');
  }

  openReclamations(): void {
    void this.router.navigate(['/reclamations']);
  }

  private loadReclamationSummary(): void {
    const userId = this.profile?.id ?? this.authService.session()?.userId;
    if (!userId || (!this.isClient && !this.isVendor)) {
      this.reclamationSummaryCount = 0;
      return;
    }

    this.isLoadingReclamationSummary = true;
    const request = this.isVendor
      ? this.reclamationService.searchByVendor(userId, {}, 0, 1)
      : this.reclamationService.getAllByClient(userId, 0, 1);

    request.subscribe({
      next: (data) => {
        this.reclamationSummaryCount = data.totalElements ?? data.content?.length ?? 0;
        this.isLoadingReclamationSummary = false;
      },
      error: () => {
        this.reclamationSummaryCount = 0;
        this.isLoadingReclamationSummary = false;
      },
    });
  }

  private loadProfile(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.authService.getProfile().subscribe({
      next: (profile) => {
        this.profile = profile;
        this.hasLocalPassword = profile.hasLocalPassword;
        this.linkedProviders = profile.linkedProviders ?? [];
        this.syncProfileForm(profile);
        this.captureProfileSnapshot();
        this.handlePhotoSelection(null);
        this.applyRouteMode();
        this.isLoading = false;
        this.loadReclamationSummary();
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = this.extractErrorMessage(error, 'Unable to load your profile.');
      },
    });
  }

  private syncProfileForm(profile: UserProfileResponseDto): void {
    this.profileForm.reset({
      fullName: profile.fullName,
      email: profile.email,
      phone: profile.phone ?? '',
      address: profile.address ?? '',
      city: profile.city ?? '',
      postalCode: profile.postalCode ?? '',
      openingTime: profile.openingTime ?? '',
      closingTime: profile.closingTime ?? '',
      description: profile.description ?? '',
      photoUrl: profile.photoUrl ?? '',
    });
    this.profileForm.updateValueAndValidity({ emitEvent: false });
  }

  private applyRouteMode(): void {
    const requestedMode = this.route.snapshot.data['profileMode'] as ProfileMode | undefined;
    if (!requestedMode) {
      return;
    }

    this.activateMode(requestedMode);
  }

  private activateMode(mode: ProfileMode): void {
    if ((mode === 'edit' || mode === 'face') && !this.profile) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.handlePhotoSelection(null);

    if (mode === 'edit' && this.profile) {
      this.syncProfileForm(this.profile);
      this.captureProfileSnapshot();
    }

    if (mode === 'password') {
      this.passwordForm.reset();
    }

    this.viewMode = mode;
  }

  private applyFaceStatus(faceStatus: FaceStatusShape): void {
    if (!this.profile) {
      return;
    }

    this.profile = {
      ...this.profile,
      faceEnrolled: faceStatus.faceEnrolled,
      faceEnrolledAt: faceStatus.faceEnrolledAt,
      faceLastVerifiedAt: faceStatus.faceLastVerifiedAt,
      faceDisabledAt: faceStatus.faceDisabledAt,
    };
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

  private businessHoursValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!this.showBusinessProfileFields) {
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

  formatDate(value: string | null | undefined): string | null {
    if (!value) {
      return null;
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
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

  private setPreviewUrl(url: string): void {
    if (this.selectedPhotoPreview.startsWith('blob:')) {
      URL.revokeObjectURL(this.selectedPhotoPreview);
    }

    this.selectedPhotoPreview = url;
  }
}
