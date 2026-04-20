import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject, Subscription, debounceTime } from 'rxjs';
import flatpickr from 'flatpickr';

import { LinkedAuthProviderDto, UserProfileResponseDto, UserRole } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';
import { formatOpeningRange, getTimeValueInMinutes } from '../../core/utils/opening-hours.util';
import { ImageUploadFieldComponent } from '../../shared/components/image-upload-field/image-upload-field.component';
import {
  ReclamationService,
  ReclamationPageResponse,
  VendorReclamationFilters,
} from '../../core/services/reclamation.service';
import {
  ReclamationDto,
  ReclamationHistoryDto,
  ReclamationMessageDto,
  ReclamationPriority,
  ReclamationType,
  SendMessageDto,
} from '../../core/models/reclamation.model';
import { WebsocketService, NotificationDto } from '../../core/services/websocket.service';
import { ToastService } from '../../core/services/toast.service';

const PHONE_PATTERN = /^[+0-9()\-\s]{8,20}$/;
const POSTAL_CODE_PATTERN = /^[A-Za-z0-9\-\s]{3,12}$/;
const STRONG_PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

type ProfileMode = 'view' | 'edit' | 'password';
type ProfileField = { label: string; value: string | null | undefined };

@Component({
  selector: 'app-profile',
  imports: [CommonModule, ReactiveFormsModule, FormsModule, ImageUploadFieldComponent, RouterLink],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent implements OnInit, OnDestroy, AfterViewInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly reclamationService = inject(ReclamationService);
  private readonly websocketService = inject(WebsocketService);
  private readonly toastService = inject(ToastService);

  private notificationSub: Subscription | null = null;

  // ── Profile ──
  isLoading = true;
  isSavingProfile = false;
  isChangingPassword = false;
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

  // ── Réclamations CLIENT ──
  reclamations: ReclamationDto[] = [];
  isLoadingReclamations = false;
  reclamationError = '';
  reclamationPage = 0;
  reclamationPageSize = 5;
  reclamationTotalElements = 0;
  reclamationTotalPages = 0;

  // ── Edit reclamation ──
  editingReclamation: ReclamationDto | null = null;
  editForm = { sujet: '', description: '', type: 'AUTRE' as ReclamationType };
  isUpdating = false;
  updateError = '';
  updateSuccess = '';

  // ── Modal ──
  selectedReclamation: ReclamationDto | null = null;
  isModalOpen = false;

  // ── Historique ──
  history: ReclamationHistoryDto[] = [];
  isLoadingHistory = false;

  // ── Chat ──
  messages: ReclamationMessageDto[] = [];
  isLoadingMessages = false;
  newMessage = '';
  isSending = false;
  activeTab: 'info' | 'history' | 'chat' = 'info';

  // ✅ ── Réclamations VENDOR (lecture seule + filtres) ──
  vendorReclamations: ReclamationDto[] = [];
  isLoadingVendorReclamations = false;
  vendorReclamationError = '';
  vendorReclamationPage = 0;
  vendorReclamationPageSize = 5;
  vendorReclamationTotalElements = 0;
  vendorReclamationTotalPages = 0;

  // Filtres avancés
  showVendorFilters = false;
  vendorSearchInput = '';
  vendorFilterStatus = '';
  vendorFilterType = '';
  vendorFilterPriority = '';
  vendorFilterFromDate = '';
  vendorFilterToDate = '';
  vendorSortBy = 'createdAt';
  vendorSortDir: 'asc' | 'desc' = 'desc';

  // Debounce de la recherche
  private readonly vendorSearchSubject = new Subject<string>();
  private vendorSearchSub: Subscription | null = null;

  // Flatpickr
  @ViewChild('vendorDateRangeInput') vendorDateRangeInput?: ElementRef<HTMLInputElement>;
  private vendorDatePickerInstance: any = null;

  get vendorActiveFiltersCount(): number {
    let count = 0;
    if (this.vendorSearchInput)    count++;
    if (this.vendorFilterStatus)   count++;
    if (this.vendorFilterType)     count++;
    if (this.vendorFilterPriority) count++;
    if (this.vendorFilterFromDate || this.vendorFilterToDate) count++;
    return count;
  }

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
    this.loadProfile();
    this.connectWebSocket();

    // ✅ Debounce pour la recherche vendor
    this.vendorSearchSub = this.vendorSearchSubject
      .pipe(debounceTime(400))
      .subscribe(() => {
        this.vendorReclamationPage = 0;
        this.loadVendorReclamations();
      });
  }

  ngAfterViewInit(): void {
    // Flatpickr est initialisé dynamiquement dans toggleVendorFilters
    // car l'input n'existe dans le DOM que quand le panneau est ouvert
  }

  ngOnDestroy(): void {
    this.notificationSub?.unsubscribe();
    this.vendorSearchSub?.unsubscribe();
    this.websocketService.disconnect();
    if (this.vendorDatePickerInstance) {
      this.vendorDatePickerInstance.destroy();
    }
    document.body.style.overflow = '';
  }

  // ════════════════════════════════════════
  // ── WebSocket ──
  // ════════════════════════════════════════

  private connectWebSocket(): void {
    this.websocketService.connect();
    this.notificationSub = this.websocketService.notifications$.subscribe(
      (notif: NotificationDto) => {
        if (notif.type === 'RECLAMATION_STATUS') {
          this.toastService.success(notif.message);
          this.loadReclamations();
          if (this.selectedReclamation?.id === notif.reclamationId) {
            this.reclamationService.getById(notif.reclamationId).subscribe(r => {
              this.selectedReclamation = r;
            });
          }
        }
        if (notif.type === 'RECLAMATION_RESPONSE') {
          this.toastService.info(notif.message);
          this.loadReclamations();
        }
        if (notif.type === 'NEW_MESSAGE') {
          if (this.isModalOpen && this.selectedReclamation?.id === notif.reclamationId) {
            this.loadMessages(notif.reclamationId);
          } else {
            this.toastService.info(notif.message);
          }
        }
      }
    );
  }

  // ════════════════════════════════════════
  // ── Getters Profile ──
  // ════════════════════════════════════════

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

  get showBusinessProfileFields(): boolean {
    return this.isVendor || this.isRecyclePartner;
  }

  get profileTypeLabel(): string {
    if (this.isVendor) return 'Vendor Store';
    if (this.isRecyclePartner) return 'Recycle Partner';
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

  get heroThemeClass(): string {
    if (this.isVendor) return 'profile-hero--vendor';
    if (this.isRecyclePartner) return 'profile-hero--partner';
    return 'profile-hero--client';
  }

  get profileInitial(): string {
    const source = this.profile?.fullName?.trim();
    return source ? source.charAt(0).toUpperCase() : 'B';
  }

  get locationSummary(): string | null {
    if (!this.profile) return null;
    return [this.profile.address, this.profile.city, this.profile.postalCode].filter(Boolean).join(', ') || null;
  }

  get overviewFields(): ProfileField[] {
    if (!this.profile) return [];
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
    if (!this.profile) return [];
    if (this.isVendor || this.isRecyclePartner) {
      return [
        { label: 'Opening Time', value: this.profile.openingTime },
        { label: 'Closing Time', value: this.profile.closingTime },
      ];
    }
    return [];
  }

  get accountFields(): ProfileField[] {
    if (!this.profile) return [];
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
    if (!this.profile || !this.showBusinessProfileFields) return null;
    return formatOpeningRange(this.profile.openingTime, this.profile.closingTime);
  }

  // ════════════════════════════════════════
  // ── Réclamations CLIENT ──
  // ════════════════════════════════════════

  get paginatedReclamations(): ReclamationDto[] {
    return this.reclamations;
  }

  loadReclamations(): void {
    if (!this.isClient) return;

    const clientId = this.authService.session()?.userId;
    if (!clientId) return;

    this.isLoadingReclamations = true;
    this.reclamationError = '';

    this.reclamationService
      .getAllByClient(clientId, this.reclamationPage, this.reclamationPageSize)
      .subscribe({
        next: (data: ReclamationPageResponse) => {
          this.reclamations = data.content;
          this.reclamationTotalElements = data.totalElements;
          this.reclamationTotalPages = data.totalPages;
          this.isLoadingReclamations = false;
        },
        error: () => {
          this.reclamationError = 'Unable to load reclamations.';
          this.isLoadingReclamations = false;
        }
      });
  }

  goToReclamationPage(page: number): void {
    this.reclamationPage = page;
    this.loadReclamations();
  }

  // ── Edit / Delete ──
  startEdit(r: ReclamationDto): void {
    this.editingReclamation = r;
    this.editForm = {
      sujet: r.sujet,
      description: r.description,
      type: r.type as ReclamationType,
    };
    this.updateError = '';
    this.updateSuccess = '';
  }

  cancelEdit(): void {
    this.editingReclamation = null;
    this.updateError = '';
    this.updateSuccess = '';
  }

  submitEdit(): void {
    if (!this.editingReclamation) return;
    this.isUpdating = true;
    this.updateError = '';
    this.updateSuccess = '';

    this.reclamationService
      .update(this.editingReclamation.id, {
        sujet: this.editForm.sujet,
        description: this.editForm.description,
        type: this.editForm.type as ReclamationType,
        priority: this.editingReclamation.priority,
        anonymous: this.editingReclamation.anonymous,
      })
      .subscribe({
        next: () => {
          this.updateSuccess = 'Reclamation updated successfully.';
          this.isUpdating = false;
          this.editingReclamation = null;
          this.loadReclamations();
        },
        error: () => {
          this.updateError = 'Unable to update reclamation.';
          this.isUpdating = false;
        },
      });
  }

  deleteReclamation(id: number): void {
    if (!confirm('Delete this reclamation?')) return;
    this.reclamationService.delete(id).subscribe({
      next: () => this.loadReclamations(),
      error: () => alert('Unable to delete reclamation.'),
    });
  }

  // ════════════════════════════════════════
  // ✅ ── Réclamations VENDOR ──
  // ════════════════════════════════════════

  loadVendorReclamations(): void {
    const vendorId = this.authService.session()?.userId;
    if (!vendorId || !this.isVendor) return;

    this.isLoadingVendorReclamations = true;
    this.vendorReclamationError = '';

    const filters: VendorReclamationFilters = {
      search:   this.vendorSearchInput,
      status:   this.vendorFilterStatus,
      type:     this.vendorFilterType,
      priority: this.vendorFilterPriority,
      fromDate: this.vendorFilterFromDate,
      toDate:   this.vendorFilterToDate,
    };

    this.reclamationService
      .searchByVendor(
        vendorId,
        filters,
        this.vendorReclamationPage,
        this.vendorReclamationPageSize,
        this.vendorSortBy,
        this.vendorSortDir
      )
      .subscribe({
        next: (data: ReclamationPageResponse) => {
          this.vendorReclamations = data.content;
          this.vendorReclamationTotalElements = data.totalElements;
          this.vendorReclamationTotalPages = data.totalPages;
          this.isLoadingVendorReclamations = false;
        },
        error: () => {
          this.vendorReclamationError = 'Unable to load reclamations.';
          this.isLoadingVendorReclamations = false;
        }
      });
  }

  goToVendorReclamationPage(page: number): void {
    this.vendorReclamationPage = page;
    this.loadVendorReclamations();
  }

  get vendorReclamationPages(): number[] {
    return Array.from({ length: this.vendorReclamationTotalPages }, (_, i) => i);
  }

  // ── ✅ Filtres vendor ──
  toggleVendorFilters(): void {
    this.showVendorFilters = !this.showVendorFilters;

    if (this.showVendorFilters) {
      setTimeout(() => this.initVendorDatePicker(), 0);
    } else if (this.vendorDatePickerInstance) {
      this.vendorDatePickerInstance.destroy();
      this.vendorDatePickerInstance = null;
    }
  }

  private initVendorDatePicker(): void {
    if (!this.vendorDateRangeInput || this.vendorDatePickerInstance) return;

    this.vendorDatePickerInstance = flatpickr(this.vendorDateRangeInput.nativeElement, {
      mode: 'range',
      dateFormat: 'Y-m-d',
      altInput: true,
      altFormat: 'd M Y',
      onChange: (selectedDates: Date[]) => {
        if (selectedDates.length === 2) {
          this.vendorFilterFromDate = this.toIsoDate(selectedDates[0], '00:00:00');
          this.vendorFilterToDate = this.toIsoDate(selectedDates[1], '23:59:59');
          this.vendorReclamationPage = 0;
          this.loadVendorReclamations();
        }
      },
    });
  }

  private toIsoDate(date: Date, time: string): string {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}T${time}`;
  }

  onVendorSearchChange(value: string): void {
    this.vendorSearchInput = value;
    this.vendorSearchSubject.next(value);
  }

  onVendorFilterChange(): void {
    this.vendorReclamationPage = 0;
    this.loadVendorReclamations();
  }

  resetVendorFilters(): void {
    this.vendorSearchInput = '';
    this.vendorFilterStatus = '';
    this.vendorFilterType = '';
    this.vendorFilterPriority = '';
    this.vendorFilterFromDate = '';
    this.vendorFilterToDate = '';
    this.vendorSortBy = 'createdAt';
    this.vendorSortDir = 'desc';

    if (this.vendorDatePickerInstance) {
      this.vendorDatePickerInstance.clear();
    }

    this.vendorReclamationPage = 0;
    this.loadVendorReclamations();
  }

  clearVendorDateRange(): void {
    this.vendorFilterFromDate = '';
    this.vendorFilterToDate = '';
    if (this.vendorDatePickerInstance) {
      this.vendorDatePickerInstance.clear();
    }
    this.vendorReclamationPage = 0;
    this.loadVendorReclamations();
  }

  // ════════════════════════════════════════
  // ── Modal ──
  // ════════════════════════════════════════

  openModal(r: ReclamationDto): void {
    this.selectedReclamation = r;
    this.isModalOpen = true;
    this.activeTab = 'info';
    this.history = [];
    this.messages = [];
    this.newMessage = '';
    document.body.style.overflow = 'hidden';
  }

  closeModal(): void {
    this.isModalOpen = false;
    this.selectedReclamation = null;
    document.body.style.overflow = '';
  }

  switchTab(tab: 'info' | 'history' | 'chat'): void {
    this.activeTab = tab;
    if (tab === 'history' && this.selectedReclamation && this.history.length === 0) {
      this.loadHistory(this.selectedReclamation.id);
    }
    if (tab === 'chat' && this.selectedReclamation && this.messages.length === 0) {
      this.loadMessages(this.selectedReclamation.id);
    }
  }

  loadHistory(id: number): void {
    this.isLoadingHistory = true;
    this.reclamationService.getHistory(id).subscribe({
      next: (data) => {
        this.history = data;
        this.isLoadingHistory = false;
      },
      error: () => this.isLoadingHistory = false,
    });
  }

  loadMessages(id: number): void {
    this.isLoadingMessages = true;
    this.reclamationService.getMessages(id).subscribe({
      next: (data) => {
        this.messages = data;
        this.isLoadingMessages = false;
        this.scrollToBottom();
      },
      error: () => this.isLoadingMessages = false,
    });
  }

  sendMessage(): void {
    if (!this.newMessage.trim() || !this.selectedReclamation || !this.authService.session()?.userId) return;
    this.isSending = true;

    const dto: SendMessageDto = {
      content: this.newMessage.trim(),
      senderId: this.authService.session()!.userId,
    };

    this.reclamationService.sendMessage(this.selectedReclamation.id, dto).subscribe({
      next: (msg) => {
        this.messages.push(msg);
        this.newMessage = '';
        this.isSending = false;
        this.scrollToBottom();
      },
      error: () => {
        this.isSending = false;
        this.toastService.danger('Unable to send message.');
      },
    });
  }

  isMyMessage(msg: ReclamationMessageDto): boolean {
    return msg.senderEmail === this.authService.session()?.email;
  }

  // ════════════════════════════════════════
  // ── Helpers ──
  // ════════════════════════════════════════

  getStatusClass(status: string): string {
    switch (status) {
      case 'OUVERTE': return 'status-open';
      case 'EN_COURS': return 'status-progress';
      case 'RESOLUE': return 'status-resolved';
      case 'REJETEE': return 'status-rejected';
      default: return '';
    }
  }

  getPriorityClass(priority: string): string {
    switch (priority) {
      case 'HAUTE': return 'priority-high';
      case 'MOYENNE': return 'priority-medium';
      case 'BASSE': return 'priority-low';
      default: return '';
    }
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = document.querySelector('.recl-modal__messages');
      if (el) el.scrollTop = el.scrollHeight;
    }, 100);
  }

  displayValue(value: string | null | undefined, fallback = 'Not provided yet'): string {
    const normalized = value?.trim();
    return normalized ? normalized : fallback;
  }

  // ════════════════════════════════════════
  // ── Profile Methods ──
  // ════════════════════════════════════════

  enterEditMode(): void {
    if (!this.profile) return;
    this.errorMessage = '';
    this.successMessage = '';
    this.syncProfileForm(this.profile);
    this.captureProfileSnapshot();
    this.handlePhotoSelection(null);
    this.viewMode = 'edit';
  }

  enterPasswordMode(): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.passwordForm.reset();
    this.handlePhotoSelection(null);
    this.viewMode = 'password';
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
    this.authService.updateProfileWithFile(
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
    ).subscribe({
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
    this.authService.changePassword({
      oldPassword: this.passwordForm.controls.oldPassword.value ?? '',
      newPassword: this.passwordForm.controls.newPassword.value ?? '',
      confirmPassword: this.passwordForm.controls.confirmPassword.value ?? '',
    }).subscribe({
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

  deactivateAccount(): void {
    const confirmed = window.confirm('Block your own account and end the current session?');
    if (!confirmed) return;
    this.isDeactivating = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.authService.deactivateAccount().subscribe({
      next: () => {
        this.isDeactivating = false;
        this.authService.forceLogout();
        void this.router.navigate(['/sign-in'], { queryParams: { reason: 'deactivated' } });
      },
      error: (error) => {
        this.isDeactivating = false;
        this.errorMessage = this.extractErrorMessage(error, 'Unable to deactivate your account.');
      },
    });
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
        this.isLoading = false;
        // ✅ Charge selon le rôle
        this.loadReclamations();
        this.loadVendorReclamations();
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
      if (!newPassword && !confirmPassword && !oldPassword) return null;
      if (newPassword && oldPassword && newPassword === oldPassword) return { samePassword: true };
      if (newPassword && confirmPassword && newPassword !== confirmPassword) return { passwordMismatch: true };
      return null;
    };
  }

  private businessHoursValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!this.showBusinessProfileFields) return null;
      const openingTime = control.get('openingTime')?.value as string | null;
      const closingTime = control.get('closingTime')?.value as string | null;
      if (!openingTime || !closingTime) return { businessHoursRequired: true };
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

  private formatDate(value: string | null | undefined): string | null {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) return fallback;
    if (typeof error.error.message === 'string' && error.error.message.trim()) return error.error.message;
    if (error.error.fields && typeof error.error.fields === 'object') {
      const messages = Object.values(error.error.fields).filter((value): value is string => typeof value === 'string');
      if (messages.length > 0) return messages.join(' ');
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