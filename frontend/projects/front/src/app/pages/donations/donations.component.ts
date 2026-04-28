import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Subject, finalize } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import flatpickr from 'flatpickr';
import { Instance } from 'flatpickr/dist/types/instance';

import { AuthService } from '../../core/services/auth.service';
import { OfferService } from '../../core/services/offer.service';
import { DonationService, DonationDto, CreateDonationDto, DonationUnit, AssociationDto, WeeklyGoalDto, ImpactDto } from '../../core/services/donation.service';
import { OfferDto } from '../../core/models/offer.model';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-donations',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './donations.component.html',
  styleUrl: './donations.component.scss',
})
export class DonationsComponent implements OnInit, OnDestroy {
  private readonly donationService = inject(DonationService);
  private readonly offerService = inject(OfferService);
  private readonly authService = inject(AuthService);
  private readonly http = inject(HttpClient);

  readonly isAuthenticated = computed(() => this.authService.isAuthenticated());

  // ✅ Liste d'unités exposée au template
  readonly unitOptions: { value: DonationUnit; label: string }[] = [
    { value: 'KG',       label: 'Kilograms (kg)' },
    { value: 'PIECES',   label: 'Pieces' },
    { value: 'LITERS',   label: 'Liters (L)' },
    { value: 'PORTIONS', label: 'Portions / meals' },
  ];

  // ── ✅ Weekly Goal Widget ──
weeklyGoal = signal<WeeklyGoalDto | null>(null);
isLoadingGoal = signal(false);
goalError = signal('');


// ── ✅ Impact Widget ──
impactData = signal<ImpactDto | null>(null);
isLoadingImpact = signal(false);
// Modal édition objectif
editGoalModalOpen = signal(false);
editGoalValue = 0;
isSavingGoal = signal(false);
editGoalError = signal('');

  // ── Liste ──
  donations = signal<DonationDto[]>([]);
  isLoading = signal(false);
  errorMessage = signal('');
  page = signal(0);
  pageSize = 5;
  totalElements = signal(0);
  totalPages = signal(0);

  // ── Formulaire création ──
  showForm = signal(false);
  isSaving = signal(false);
  formSuccess = signal('');
  formError = signal('');
  offers = signal<OfferDto[]>([]);
  isOffersLoading = signal(false);

  associations = signal<AssociationDto[]>([]);
  isAssociationsLoading = signal(false);

  // ✅ Form enrichi
  form: {
    quantity: number;
    unit: DonationUnit;
    pickupDate: string | null;
    notes: string;
    associationId: number | null;
    offerId: number | null;
  } = {
    quantity: 1,
    unit: 'KG',
    pickupDate: null,
    notes: '',
    associationId: null,
    offerId: null,
  };

  // ── Edit ──
  editingDonation: DonationDto | null = null;
  editForm: {
    quantity: number;
    unit: DonationUnit;
    pickupDate: string | null;
    notes: string;
    associationId: number | null;
  } = {
    quantity: 1,
    unit: 'KG',
    pickupDate: null,
    notes: '',
    associationId: null,
  };
  isUpdating = false;
  editError = '';
  editSuccess = '';
  isExporting = false;

  // ✅ Modal annulation
  cancelModalOpen = signal(false);
  cancelTargetId: number | null = null;
  cancelReason = '';
  cancelError = signal('');
  isCancelling = signal(false);

  // ✅ Filtres
  showFilters = signal(false);
  searchInput = signal('');
  filterStatus = signal<'EN_ATTENTE' | 'ACCEPTEE' | 'LIVREE' | 'ANNULEE' | ''>('');
  filterAssociationId = signal<number | null>(null);
  filterFromDate = signal<string>('');
  filterToDate = signal<string>('');
  sortBy = signal<'createdAt' | 'quantity'>('createdAt');
  sortDir = signal<'asc' | 'desc'>('desc');

  private searchSubject = new Subject<string>();

  // ✅ Flatpickr range — viewChild signal réactif
  // ✅ Flatpickr range — viewChild signal réactif (filtres)
dateRangeInput = viewChild<ElementRef<HTMLInputElement>>('dateRangeInput');
private datePickerInstance?: Instance;

// ✅ Flatpickr datetime — pickup date dans le formulaire création
pickupDateInput = viewChild<ElementRef<HTMLInputElement>>('pickupDateInput');
private pickupDatePickerInstance?: Instance;

// ✅ Flatpickr datetime — pickup date dans le formulaire édition
editPickupDateInput = viewChild<ElementRef<HTMLInputElement>>('editPickupDateInput');
private editPickupDatePickerInstance?: Instance;

  // ✅ Compte combien de filtres sont actifs (pour le badge)
  activeFiltersCount = computed(() => {
    let count = 0;
    if (this.searchInput().trim()) count++;
    if (this.filterStatus()) count++;
    if (this.filterAssociationId()) count++;
    if (this.filterFromDate()) count++;
    if (this.filterToDate()) count++;
    return count;
  });

  readonly deliveredDonationsCount = computed(
    () => this.impactData()?.totalDonations ?? this.donations().filter((donation) => donation.status === 'LIVREE').length,
  );
  readonly pendingDonationsCount = computed(
    () => this.donations().filter((donation) => donation.status === 'EN_ATTENTE').length,
  );
  readonly donatedKgTotal = computed(
    () => this.impactData()?.totalKg ?? this.donations().reduce((total, donation) => total + (donation.unit === 'KG' ? donation.quantity : 0), 0),
  );
  readonly associationsHelpedCount = computed(
    () => this.impactData()?.totalAssociationsHelped
      ?? new Set(this.donations().map((donation) => donation.association?.id).filter(Boolean)).size,
  );

  constructor() {
  // ✅ Range picker (filtres)
  effect(() => {
    const inputRef = this.dateRangeInput();
    if (inputRef && this.showFilters()) {
      setTimeout(() => this.initDatePicker(), 0);
    }
  });

  // ✅ Pickup date picker (formulaire création)
  effect(() => {
    const inputRef = this.pickupDateInput();
    if (inputRef && this.showForm()) {
      setTimeout(() => this.initPickupDatePicker(), 0);
    }
  });

  // ✅ Pickup date picker (formulaire édition)
  effect(() => {
    const inputRef = this.editPickupDateInput();
    if (inputRef && this.editingDonation) {
      setTimeout(() => this.initEditPickupDatePicker(), 0);
    }
  });
}
  ngOnInit(): void {
    this.loadDonations();
    this.loadOffers();
    this.loadAssociations();
    this.loadWeeklyGoal();  // ✅
    this.loadImpact();  // ✅ AJOUTE CETTE LIGNE



    // ✅ Debounce sur la recherche
    this.searchSubject
      .pipe(debounceTime(400), distinctUntilChanged())
      .subscribe((value) => {
        this.searchInput.set(value);
        this.page.set(0);
        this.loadDonations();
      });
  }
ngOnDestroy(): void {
  this.datePickerInstance?.destroy();
  this.pickupDatePickerInstance?.destroy();
  this.editPickupDatePickerInstance?.destroy();
}

  private initDatePicker(): void {
    const inputRef = this.dateRangeInput();
    if (!inputRef?.nativeElement) return;

    // Détruit l'ancienne instance si elle existe (au cas où le panneau a été fermé/rouvert)
    this.datePickerInstance?.destroy();

    this.datePickerInstance = flatpickr(inputRef.nativeElement, {
      mode: 'range',
      dateFormat: 'M j, Y',
      altInput: false,
      allowInput: false,
      showMonths: 1,
      monthSelectorType: 'static',
      onChange: (selectedDates) => {
        if (selectedDates.length === 2) {
          this.filterFromDate.set(this.toIsoDate(selectedDates[0]));
          this.filterToDate.set(this.toIsoDate(selectedDates[1]));
          this.onFilterChange();
        } else if (selectedDates.length === 0) {
          this.filterFromDate.set('');
          this.filterToDate.set('');
          this.onFilterChange();
        }
      },
    });
  }
  private initPickupDatePicker(): void {
  const inputRef = this.pickupDateInput();
  if (!inputRef?.nativeElement) return;

  this.pickupDatePickerInstance?.destroy();

  this.pickupDatePickerInstance = flatpickr(inputRef.nativeElement, {
    enableTime: true,
    dateFormat: 'Y-m-d H:i',
    altInput: true,
    altFormat: 'M j, Y at H:i',
    time_24hr: true,
    minuteIncrement: 15,
    minDate: 'today',
    defaultDate: this.form.pickupDate || undefined,
    onChange: (selectedDates) => {
      // ✅ Format ISO compatible Spring Boot LocalDateTime
      this.form.pickupDate = selectedDates[0]
        ? this.toIsoDateTime(selectedDates[0])
        : null;
    },
  });
}

private initEditPickupDatePicker(): void {
  const inputRef = this.editPickupDateInput();
  if (!inputRef?.nativeElement) return;

  this.editPickupDatePickerInstance?.destroy();

  this.editPickupDatePickerInstance = flatpickr(inputRef.nativeElement, {
    enableTime: true,
    dateFormat: 'Y-m-d H:i',
    altInput: true,
    altFormat: 'M j, Y at H:i',
    time_24hr: true,
    minuteIncrement: 15,
    minDate: 'today',
    defaultDate: this.editForm.pickupDate || undefined,
   onChange: (selectedDates) => {
  this.editForm.pickupDate = selectedDates[0]
    ? this.toIsoDateTime(selectedDates[0])
    : null;
},
  });
}

  /** Convertit une Date JS en string ISO 'YYYY-MM-DD' */
  private toIsoDate(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  /** Convertit une Date JS en format ISO 'YYYY-MM-DDTHH:mm:ss' pour Spring Boot */
private toIsoDateTime(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
         `T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
}
  clearDateRange(): void {
    this.datePickerInstance?.clear();
    this.filterFromDate.set('');
    this.filterToDate.set('');
    this.onFilterChange();
  }

  // ── Chargement avec filtres ──
  loadDonations(): void {
    const vendorId = this.authService.session()?.userId;
    if (!vendorId) return;

    this.isLoading.set(true);
    this.errorMessage.set('');

    const filters = {
      search: this.searchInput(),
      status: this.filterStatus() || null,
      associationId: this.filterAssociationId(),
      fromDate: this.filterFromDate() ? `${this.filterFromDate()}T00:00:00` : null,
      toDate: this.filterToDate() ? `${this.filterToDate()}T23:59:59` : null,
    };

    this.donationService
      .searchByVendor(
        vendorId,
        filters,
        this.page(),
        this.pageSize,
        this.sortBy(),
        this.sortDir()
      )
      .subscribe({
        next: (data) => {
          this.donations.set(data.content);
          this.totalElements.set(data.totalElements);
          this.totalPages.set(data.totalPages);
          this.isLoading.set(false);
        },
        error: () => {
          this.errorMessage.set('Unable to load donations.');
          this.isLoading.set(false);
        },
      });
  }

  // ── ✅ Weekly Goal ──
loadWeeklyGoal(): void {
  const vendorId = this.authService.session()?.userId;
  if (!vendorId) return;

  this.isLoadingGoal.set(true);
  this.goalError.set('');

  this.donationService.getWeeklyGoalWidget(vendorId).subscribe({
    next: (data) => {
      this.weeklyGoal.set(data);
      this.isLoadingGoal.set(false);
    },
    error: () => {
      this.goalError.set('Unable to load weekly goal.');
      this.isLoadingGoal.set(false);
    }
  });
}
loadImpact(): void {
  const vendorId = this.authService.session()?.userId;
  if (!vendorId) return;

  this.isLoadingImpact.set(true);
  this.donationService.getVendorImpact(vendorId).subscribe({
    next: (data) => {
      this.impactData.set(data);
      this.isLoadingImpact.set(false);
    },
    error: () => this.isLoadingImpact.set(false)
  });
}

// ✅ Helper pour l'emoji du niveau
getLevelEmoji(level: string): string {
  switch (level) {
    case 'Hero':      return '🦸';
    case 'Champion':  return '🏆';
    case 'Regular':   return '🌱';
    case 'Starter':   return '🌿';
    default:          return '👋';
  }
}

openEditGoalModal(): void {
  const goal = this.weeklyGoal();
  if (!goal) return;
  this.editGoalValue = goal.goalKg;
  this.editGoalError.set('');
  this.editGoalModalOpen.set(true);
}

closeEditGoalModal(): void {
  this.editGoalModalOpen.set(false);
  this.editGoalError.set('');
}

saveGoal(): void {
  const vendorId = this.authService.session()?.userId;
  if (!vendorId) return;

  if (!this.editGoalValue || this.editGoalValue <= 0) {
    this.editGoalError.set('Goal must be greater than 0 kg.');
    return;
  }

  this.isSavingGoal.set(true);
  this.editGoalError.set('');

  this.donationService.updateWeeklyGoal(vendorId, this.editGoalValue).subscribe({
    next: (data) => {
      this.weeklyGoal.set(data);
      this.isSavingGoal.set(false);
      this.closeEditGoalModal();
    },
    error: () => {
      this.editGoalError.set('Unable to save goal.');
      this.isSavingGoal.set(false);
    }
  });
}

resetGoalToAuto(): void {
  const vendorId = this.authService.session()?.userId;
  if (!vendorId) return;

  if (!confirm('Reset to the auto-calculated goal?')) return;

  this.isSavingGoal.set(true);

  this.donationService.resetWeeklyGoal(vendorId).subscribe({
    next: (data) => {
      this.weeklyGoal.set(data);
      this.isSavingGoal.set(false);
      this.closeEditGoalModal();
    },
    error: () => {
      this.isSavingGoal.set(false);
    }
  });
}

// ✅ Helper pour la couleur de la barre selon le progrès
getProgressBarClass(percent: number): string {
  if (percent >= 100) return 'goal-bar--success';
  if (percent >= 70) return 'goal-bar--high';
  if (percent >= 40) return 'goal-bar--medium';
  return 'goal-bar--low';
}

  loadOffers(): void {
    const vendorId = this.authService.session()?.userId;
    this.isOffersLoading.set(true);
    this.offerService.getAll(0, 100).subscribe({
      next: (result) => {
        this.offers.set((result.content ?? []).filter((offer) =>
          offer.vendor?.id === vendorId &&
          offer.status === 'ACTIVE' &&
          (offer.quantityAvailable ?? 0) > 0
        ));
        this.isOffersLoading.set(false);
      },
      error: () => this.isOffersLoading.set(false),
    });
  }

  loadAssociations(): void {
    this.isAssociationsLoading.set(true);
    this.http.get<AssociationDto[]>(
      `${environment.apiBaseUrl}/api/associations/active`
    ).subscribe({
      next: (data) => {
        this.associations.set(data);
        this.isAssociationsLoading.set(false);
      },
      error: () => this.isAssociationsLoading.set(false),
    });
  }

  // ── ✅ Filtres ──
  toggleFilters(): void {
    this.showFilters.set(!this.showFilters());
    // L'effect dans le constructor s'occupe automatiquement d'init flatpickr
  }

  onSearchChange(value: string): void {
    this.searchSubject.next(value);
  }

  onFilterChange(): void {
    this.page.set(0);
    this.loadDonations();
  }

  resetFilters(): void {
    this.searchInput.set('');
    this.filterStatus.set('');
    this.filterAssociationId.set(null);
    this.filterFromDate.set('');
    this.filterToDate.set('');
    this.sortBy.set('createdAt');
    this.sortDir.set('desc');
    this.datePickerInstance?.clear();
    this.page.set(0);
    this.loadDonations();
  }

  // ── Création ──
  toggleForm(): void {
    this.showForm.set(!this.showForm());
    this.formSuccess.set('');
    this.formError.set('');
    this.resetForm();
  }

  submit(): void {
    const vendorId = this.authService.session()?.userId;
    if (!vendorId || !this.form.offerId || !this.form.associationId) {
      this.formError.set('Please fill all required fields.');
      return;
    }
    const selectedOffer = this.selectedOffer;
    if (!selectedOffer) {
      this.formError.set('Please select an available offer.');
      return;
    }
    if (!this.form.quantity || this.form.quantity <= 0) {
      this.formError.set('Quantity must be greater than 0.');
      return;
    }
    if (this.form.quantity > selectedOffer.quantityAvailable) {
      this.formError.set(`Only ${selectedOffer.quantityAvailable} unit(s) are available for this offer.`);
      return;
    }

    this.isSaving.set(true);
    this.formError.set('');
    this.formSuccess.set('');

    const payload: CreateDonationDto = {
      quantity: this.form.quantity,
      unit: this.form.unit,
      pickupDate: this.form.pickupDate || null,
      notes: this.form.notes?.trim() || null,
    };

    this.donationService
      .create(payload, vendorId, this.form.offerId, this.form.associationId)
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: () => {
          this.formSuccess.set('Donation created successfully!');
          this.resetForm();
          this.showForm.set(false);
          this.loadDonations();
          this.loadOffers();
        },
        error: (err) => {
          this.formError.set(err?.error?.message ?? 'Error creating donation.');
        },
      });
  }

  // ── Edit ──
  startEdit(d: DonationDto): void {
    this.editingDonation = d;
    this.editForm = {
      quantity: d.quantity,
      unit: d.unit ?? 'KG',
      pickupDate: d.pickupDate ? this.toDatetimeLocal(d.pickupDate) : null,
      notes: d.notes ?? '',
      associationId: d.association?.id ?? null,
    };
    this.editError = '';
    this.editSuccess = '';
  }

  cancelEdit(): void {
    this.editingDonation = null;
    this.editError = '';
    this.editSuccess = '';
  }

  submitEdit(): void {
    if (!this.editingDonation) return;
    const availableWithCurrent = (this.editingDonation.offer?.id
      ? (this.offers().find((offer) => offer.id === this.editingDonation?.offer?.id)?.quantityAvailable ?? 0)
      : 0) + this.editingDonation.quantity;
    if (!this.editForm.quantity || this.editForm.quantity <= 0) {
      this.editError = 'Quantity must be greater than 0.';
      return;
    }
    if (this.editForm.quantity > availableWithCurrent) {
      this.editError = `Only ${availableWithCurrent} unit(s) are available for this offer.`;
      return;
    }
    this.isUpdating = true;
    this.editError = '';
    this.editSuccess = '';

    const payload: any = {
      quantity: this.editForm.quantity,
      unit: this.editForm.unit,
      pickupDate: this.editForm.pickupDate || null,
      notes: this.editForm.notes?.trim() || null,
      association: this.editForm.associationId
        ? { id: this.editForm.associationId }
        : null,
    };

    this.donationService
      .update(this.editingDonation.id, payload)
      .subscribe({
        next: () => {
          this.editSuccess = 'Donation updated successfully!';
          this.isUpdating = false;
          this.editingDonation = null;
          this.loadDonations();
          this.loadOffers();
        },
        error: () => {
          this.editError = 'Unable to update donation.';
          this.isUpdating = false;
        },
      });
  }

  // ── Delete ──
  deleteDonation(id: number): void {
    if (!confirm('Delete this donation?')) return;
    this.donationService.delete(id).subscribe({
      next: () => this.loadDonations(),
      error: () => alert('Unable to delete donation.'),
    });
  }

  // ── Cancel via modal ──
  openCancelModal(id: number): void {
    this.cancelTargetId = id;
    this.cancelReason = '';
    this.cancelError.set('');
    this.cancelModalOpen.set(true);
  }

  closeCancelModal(): void {
    this.cancelModalOpen.set(false);
    this.cancelTargetId = null;
    this.cancelReason = '';
    this.cancelError.set('');
  }

  confirmCancel(): void {
    if (!this.cancelTargetId) return;

    const reason = this.cancelReason.trim();
    if (!reason) {
      this.cancelError.set('Please provide a reason for cancellation.');
      return;
    }

    this.isCancelling.set(true);
    this.cancelError.set('');

    this.donationService
      .changerStatus(this.cancelTargetId, 'ANNULEE', reason)
      .pipe(finalize(() => this.isCancelling.set(false)))
      .subscribe({
        next: () => {
          this.closeCancelModal();
          this.loadDonations();
        },
        error: (err) => {
          this.cancelError.set(err?.error?.message ?? 'Unable to cancel donation.');
        },
      });
  }

  // ── PDF ──
  exportPdf(): void {
    const vendorId = this.authService.session()?.userId;
    if (!vendorId) return;

    this.isExporting = true;
    this.donationService.exportPdf(vendorId).subscribe({
      next: (blob) => {
        blob.text().then(html => {
          const win = window.open('', '_blank');
          if (win) {
            win.document.write(html);
            win.document.close();
            setTimeout(() => win.print(), 500);
          }
        });
        this.isExporting = false;
      },
      error: () => {
        alert('Unable to export PDF.');
        this.isExporting = false;
      },
    });
  }

  // ── Pagination ──
  goToPage(p: number): void {
    this.page.set(p);
    this.loadDonations();
  }

  // ── Helpers ──
  getStatusClass(status: string): string {
  switch (status) {
    case 'EN_ATTENTE': return 'status-pending';
    case 'ACCEPTEE':   return 'status-accepted';
    case 'LIVREE':     return 'status-delivered';
    case 'ANNULEE':    return 'status-cancelled';
    case 'EXPIREE':    return 'status-expired';    // ✅ NEW
    default: return '';
  }
}

/** ✅ Vérifie si la donation est en attente depuis plus de 6h */
isAwaitingPickup(d: DonationDto): boolean {
  if (d.status !== 'EN_ATTENTE') return false;
  const created = new Date(d.createdAt).getTime();
  const now = Date.now();
  const sixHours = 6 * 60 * 60 * 1000;
  return (now - created) > sixHours;
}

  getAssociationName(d: DonationDto): string {
    return (d as any).association?.name ?? (d as any).associationName ?? 'N/A';
  }

  getUnitLabel(unit: DonationUnit | null | undefined): string {
    switch (unit) {
      case 'KG':       return 'kg';
      case 'PIECES':   return 'pcs';
      case 'LITERS':   return 'L';
      case 'PORTIONS': return 'portions';
      default:         return '';
    }
  }

  /** Convertit un ISO string en valeur compatible <input type="datetime-local"> */
  private toDatetimeLocal(iso: string): string {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages() }, (_, i) => i);
  }

  get selectedOffer(): OfferDto | undefined {
    return this.offers().find((offer) => offer.id === Number(this.form.offerId));
  }

  private resetForm(): void {
    this.form = {
      quantity: 1,
      unit: 'KG',
      pickupDate: null,
      notes: '',
      associationId: null,
      offerId: null,
    };
  }
}
