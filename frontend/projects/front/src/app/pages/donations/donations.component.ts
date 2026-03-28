import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { OfferService } from '../../core/services/offer.service';
import {
  DonationService,
  DonationDto,
  CreateDonationDto,
} from '../../core/services/donation.service';
import { OfferDto } from '../../core/models/offer.model';

@Component({
  selector: 'app-donations',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './donations.component.html',
  styleUrl: './donations.component.scss',
})
export class DonationsComponent implements OnInit {
  private readonly donationService = inject(DonationService);
  private readonly offerService = inject(OfferService);
  private readonly authService = inject(AuthService);

  readonly isAuthenticated = computed(() => this.authService.isAuthenticated());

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

  form: CreateDonationDto & { offerId: number | null } = {
    quantity: 1,
    associationName: '',
    offerId: null,
  };

  // ── Edit ──
  editingDonation: DonationDto | null = null;
  editForm: { quantity: number; associationName: string } = {
    quantity: 1,
    associationName: '',
  };
  isUpdating = false;
  editError = '';
  editSuccess = '';

  ngOnInit(): void {
    this.loadDonations();
    this.loadOffers();
  }

  // ── Chargement ──
  loadDonations(): void {
    const vendorId = this.authService.session()?.userId;
    if (!vendorId) return;

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.donationService.getByVendor(vendorId, this.page(), this.pageSize).subscribe({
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

  loadOffers(): void {
    this.isOffersLoading.set(true);
    this.offerService.getAll(0, 100).subscribe({
      next: (result) => {
        this.offers.set(result.content ?? []);
        this.isOffersLoading.set(false);
      },
      error: () => this.isOffersLoading.set(false),
    });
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
    if (!vendorId || !this.form.offerId) {
      this.formError.set('Please fill all fields including an offer.');
      return;
    }

    this.isSaving.set(true);
    this.formError.set('');
    this.formSuccess.set('');

    this.donationService
      .create(
        { quantity: this.form.quantity, associationName: this.form.associationName },
        vendorId,
        this.form.offerId
      )
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: () => {
          this.formSuccess.set('Donation created successfully!');
          this.resetForm();
          this.showForm.set(false);
          this.loadDonations();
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
      associationName: d.associationName,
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
    this.isUpdating = true;
    this.editError = '';
    this.editSuccess = '';

    this.donationService
      .update(this.editingDonation.id, {
        quantity: this.editForm.quantity,
        associationName: this.editForm.associationName,
      })
      .subscribe({
        next: () => {
          this.editSuccess = 'Donation updated successfully!';
          this.isUpdating = false;
          this.editingDonation = null;
          this.loadDonations();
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

  // ── Cancel ──
  annuler(id: number): void {
    if (!confirm('Cancel this donation?')) return;
    this.donationService.changerStatus(id, 'ANNULEE').subscribe({
      next: () => this.loadDonations(),
      error: () => alert('Unable to cancel donation.'),
    });
  }

  // ── Pagination ──
  goToPage(p: number): void {
    this.page.set(p);
    this.loadDonations();
  }

  // ── PDF ──
isExporting = false;


 exportPdf(): void {
  const vendorId = this.authService.session()?.userId;
  if (!vendorId) return;

  this.isExporting = true;
  this.donationService.exportPdf(vendorId).subscribe({
    next: (blob) => {
      // ✅ Crée un fichier HTML et l'ouvre pour impression
      const text = blob.text().then(html => {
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

  // ── Helpers ──
  getStatusClass(status: string): string {
    switch (status) {
      case 'EN_ATTENTE': return 'status-pending';
      case 'ACCEPTEE':   return 'status-accepted';
      case 'LIVREE':     return 'status-delivered';
      case 'ANNULEE':    return 'status-cancelled';
      default: return '';
    }
  }

  canEdit(status: string): boolean {
    return status === 'EN_ATTENTE';
  }

  canCancel(status: string): boolean {
    return status === 'EN_ATTENTE';
  }

  canDelete(status: string): boolean {
    return status === 'EN_ATTENTE';
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages() }, (_, i) => i);
  }

  private resetForm(): void {
    this.form = { quantity: 1, associationName: '', offerId: null };
  }
}