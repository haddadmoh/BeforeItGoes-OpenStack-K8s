import { Component, OnInit, OnDestroy, ChangeDetectorRef, ViewChild, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatNativeDateModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, filter } from 'rxjs/operators';
import { Overlay } from '@angular/cdk/overlay';
import { OfferService } from '../services/offer.service';
import { OfferResponseDTO, OfferPageResponseDTO } from '../models/offer.model';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { EditOfferDialogComponent } from '../edit-offer-dialog/edit-offer-dialog.component';
import { ReservationDialogComponent } from '../reservation-dialog/reservation-dialog.component';
import { AuthService } from '../../../../core/services/auth.service';
import { FavoritesService } from '../services/favorites.service';

@Component({
  selector: 'app-offers-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    MatIconModule,
    MatButtonModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDialogModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatPaginatorModule,
  ],
  templateUrl: './offers-list.component.html',
  styleUrls: ['./offers-list.component.scss'],
})
export class OffersListComponent implements OnInit, OnDestroy {
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  // ── Data ────────────────────────────────────────────────
  offers: OfferResponseDTO[] = [];
  isLoading = true;
  hasError = false;

  // ── Pagination ──────────────────────────────────────────
  currentPage = 0;
  pageSize = 9;
  totalElements = 0;
  totalPages = 0;

  // ── Search & Filter ─────────────────────────────────────
  searchCtrl = new FormControl('');
  statusCtrl = new FormControl('ALL');

  readonly statusOptions = [
    { value: 'ALL', label: 'All Statuses' },
    { value: 'ACTIVE', label: 'Active' },
    { value: 'ARCHIVED', label: 'Archived' },
    { value: 'SOLD_OUT', label: 'Sold Out' },
    { value: 'EXPIRED', label: 'Expired' },
  ];

  private subs = new Subscription();

  constructor(
    private offerService: OfferService,
    private authService: AuthService,
    public favoritesService: FavoritesService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    @Inject(Overlay) private overlay: Overlay,
    @Inject(MatDialog) private dialog: MatDialog,
    @Inject(MatSnackBar) private snackBar: MatSnackBar,
  ) {}

  // ── Role helpers ────────────────────────────────────────
  get isVendor(): boolean {
    return this.authService.currentRole() === 'VENDOR';
  }
  get isClient(): boolean {
    return this.authService.currentRole() === 'CLIENT';
  }

  // ── Stats ───────────────────────────────────────────────
  get totalOffers() {
    return this.totalElements;
  }
  get activeOffers() {
    return this.offers.filter((o) => o.status === 'ACTIVE').length;
  }
  get avgDiscount(): number {
    if (!this.offers.length) return 0;
    const sum = this.offers.reduce(
      (acc, o) => acc + Math.round(((o.originalPrice - o.discountedPrice) / o.originalPrice) * 100),
      0,
    );
    return Math.round(sum / this.offers.length);
  }

  // ── Lifecycle ───────────────────────────────────────────
  ngOnInit(): void {
    // ✅ Charger les favoris si CLIENT
    if (this.isClient) {
      this.favoritesService.loadMyFavorites().subscribe();
    }

    // ✅ Reload on navigation
    this.subs.add(
      this.router.events
        .pipe(filter((e) => e instanceof NavigationEnd))
        .subscribe(() => this.resetAndLoad()),
    );

    // ✅ AJAX search — debounce 400ms
    this.subs.add(
      this.searchCtrl.valueChanges
        .pipe(debounceTime(400), distinctUntilChanged())
        .subscribe(() => this.resetAndLoad()),
    );

    // ✅ Filter status — VENDOR uniquement
    if (this.isVendor) {
      this.subs.add(this.statusCtrl.valueChanges.subscribe(() => this.resetAndLoad()));
    }

    this.loadOffers();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  // ── Reset page et charger ───────────────────────────────
  resetAndLoad(): void {
    this.currentPage = 0;
    if (this.paginator) this.paginator.firstPage();
    this.loadOffers();
  }

  // ── Load — selon le rôle ────────────────────────────────
  loadOffers(): void {
    this.isLoading = true;
    this.hasError = false;
    this.cdr.detectChanges();

    const search = this.searchCtrl.value ?? '';
    // ✅ CLIENT → ignorer le filtre status (backend force ACTIVE)
    const status = this.isClient ? 'ALL' : (this.statusCtrl.value ?? 'ALL');

    const request$ = this.isVendor
      ? this.offerService.getMyOffers(this.currentPage, this.pageSize, search, status)
      : this.offerService.getOffers(this.currentPage, this.pageSize, search, status);

    this.subs.add(
      request$.subscribe({
        next: (page: OfferPageResponseDTO) => {
          this.offers = page.content;
          this.totalElements = page.totalElements;
          this.totalPages = page.totalPages;
          this.isLoading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.hasError = true;
          this.isLoading = false;
          this.cdr.detectChanges();
          console.error(err);
        },
      }),
    );
  }

  // ✅ Pagination event
  onPageChange(event: PageEvent): void {
    this.currentPage = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadOffers();
  }

  // ── ✅ Toggle Favorite (CLIENT uniquement) ──────────────
  onToggleFavorite(event: Event, offerId: number): void {
    event.stopPropagation();

    this.favoritesService.toggleFavorite(offerId).subscribe({
      next: () => {
        const isFav = this.favoritesService.isFavorite(offerId);
        this.snackBar.open(isFav ? '❤️ Added to favorites' : '🤍 Removed from favorites', 'Close', {
          duration: 2000,
          panelClass: isFav ? ['snack-success'] : [],
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.snackBar.open(err?.error?.message || '❌ Error updating favorites', 'Close', {
          duration: 3000,
          panelClass: ['snack-error'],
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
      },
    });
  }

  // ── Reserve (CLIENT) ───────────────────────────────────
  /**
   * Opens the ReservationDialog for the given offer.
   *
   * The dialog collects quantity + pickup time, writes the data to
   * ReservationTempService (sessionStorage), then opens the location picker.
   * After the location picker closes, the dialog navigates to /payment.
   * PaymentComponent reads the temp data and calls createReservation() on
   * payment confirmation — so the reservation is only created when the user
   * actually pays, not before.
   *
   * NEVER use routerLink="/payment/:offerId" for the Reserve button.
   * That would pass the offer ID as a reservation ID, causing a 404 on the
   * backend when PaymentComponent tries to load the non-existent reservation.
   */
  openReservationDialog(offer: OfferResponseDTO): void {
    console.log('[OffersListComponent] openReservationDialog | offerId=%d | title=%s',
      offer.id, offer.title);

    const ref = this.dialog.open(ReservationDialogComponent, {
      width:      '520px',
      maxWidth:   '95vw',
      maxHeight:  '90vh',
      panelClass: 'reservation-dialog-panel',
      data:       offer,
      autoFocus:  false,
    });

    ref.afterClosed().subscribe((confirmed: boolean) => {
      if (confirmed) {
        console.log('[OffersListComponent] Reservation dialog confirmed — refreshing offer stock');
        // Reload the offer to reflect the updated stock after a successful booking
        this.loadOffers();
      }
    });
  }

  // ── Edit dialog (VENDOR) ────────────────────────────────
  openEditDialog(offer: OfferResponseDTO): void {
    const ref = this.dialog.open(EditOfferDialogComponent, {
      width: '680px',
      maxWidth: '95vw',
      maxHeight: '90vh',
      panelClass: 'edit-offer-dialog-panel',
      data: offer,
      autoFocus: false,
      restoreFocus: false,
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
    });
    ref.afterClosed().subscribe((updated: OfferResponseDTO | null) => {
      if (updated) {
        this.offers = this.offers.map((o) => (o.id === updated.id ? updated : o));
        this.cdr.detectChanges();
      }
    });
  }

  // ── Delete (VENDOR) ─────────────────────────────────────
  confirmDelete(offer: OfferResponseDTO): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      autoFocus: false,
      restoreFocus: true,
      data: {
        title: 'Delete Offer',
        message: `You are about to delete <strong>${offer.title}</strong>. This action cannot be undone.`,
        variant: 'review',
        icon: 'delete_forever',
        confirmIcon: 'delete_forever',
        tone: 'danger',
        confirmLabel: 'Delete offer',
        cancelLabel: 'Cancel',
      },
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (confirmed) this.deleteOffer(offer);
    });
  }

  private deleteOffer(offer: OfferResponseDTO): void {
    this.offerService.deleteOffer(offer.id).subscribe({
      next: () => {
        this.offers = this.offers.filter((o) => o.id !== offer.id);
        this.totalElements = Math.max(0, this.totalElements - 1);
        this.cdr.detectChanges();
        this.snackBar.open(`✅ "${offer.title}" deleted successfully.`, 'Close', {
          duration: 4000,
          panelClass: ['snack-success'],
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
      },
      error: () => {
        this.snackBar.open('❌ Error deleting offer. Please try again.', 'Close', {
          duration: 4000,
          panelClass: ['snack-error'],
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
      },
    });
  }

  // ── Helpers ─────────────────────────────────────────────
  getOfferVendorBadges(offer: OfferResponseDTO): string[] {
    const rawBadges = offer.vendorBadges;

    if (Array.isArray(rawBadges) && rawBadges.length > 0) {
      return rawBadges.filter((badge) => typeof badge === 'string' && badge.trim().length > 0);
    }

    const singleBadge = offer.vendorBadge;
    return typeof singleBadge === 'string' && singleBadge.trim().length > 0 ? [singleBadge.trim()] : [];
  }

  formatVendorBadge(badge: string): string {
    const normalized = (badge ?? '').trim().toUpperCase();

    if (normalized === 'TOP_VENDOR') {
      return 'Top Vendor';
    }

    if (normalized === 'NORMAL') {
      return 'Trusted Vendor';
    }

    if (normalized === 'LOW_PERFORMER') {
      return 'Needs Attention';
    }

    return normalized
      .toLowerCase()
      .split('_')
      .filter((part) => part.length > 0)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  getVendorBadgeTone(badge: string): 'top' | 'normal' | 'low' | 'default' {
    const normalized = (badge ?? '').trim().toUpperCase();

    if (normalized === 'TOP_VENDOR') {
      return 'top';
    }

    if (normalized === 'NORMAL') {
      return 'normal';
    }

    if (normalized === 'LOW_PERFORMER') {
      return 'low';
    }

    return 'default';
  }

  getVendorBadgeIcon(badge: string): string {
    const tone = this.getVendorBadgeTone(badge);

    if (tone === 'top') {
      return 'workspace_premium';
    }

    if (tone === 'normal') {
      return 'verified';
    }

    if (tone === 'low') {
      return 'priority_high';
    }

    return 'military_tech';
  }

  getDiscount(offer: OfferResponseDTO): number {
    return Math.round(((offer.originalPrice - offer.discountedPrice) / offer.originalPrice) * 100);
  }

  formatTnd(value: number): string {
    const cleanValue = Number(value);
    return `${cleanValue} TND`;
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      ACTIVE: 'Active',
      ARCHIVED: 'Archived',
      SOLD_OUT: 'Sold Out',
      EXPIRED: 'Expired',
    };
    return map[status] ?? status;
  }

  getCategoryIcon(category: string): string {
    const map: Record<string, string> = {
      BAKERY: 'bakery_dining',
      PASTRY: 'cake',
      RESTAURANT: 'restaurant',
      SUPERMARKET: 'local_grocery_store',
      FRUITS_VEGETABLES: 'eco',
    };
    return map[category] ?? 'category';
  }

  formatTime(dt: string): string {
    if (!dt) return '—';
    return new Date(dt).toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Africa/Tunis',
    });
  }

  trackById(_: number, offer: OfferResponseDTO): number {
    return offer.id;
  }
}




