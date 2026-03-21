import {
  Component, OnInit, OnDestroy, ChangeDetectorRef, ViewChild
} from '@angular/core';
import { CommonModule }                         from '@angular/common';
import { RouterModule, Router, NavigationEnd }  from '@angular/router';
import { ReactiveFormsModule, FormControl }     from '@angular/forms';
import { MatIconModule }                        from '@angular/material/icon';
import { MatButtonModule }                      from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule }       from '@angular/material/snack-bar';
import { MatProgressSpinnerModule }             from '@angular/material/progress-spinner';
import { MatTooltipModule }                     from '@angular/material/tooltip';
import { MatDialog, MatDialogModule }           from '@angular/material/dialog';
import { MatNativeDateModule }                  from '@angular/material/core';
import { MatFormFieldModule }                   from '@angular/material/form-field';
import { MatInputModule }                       from '@angular/material/input';
import { MatSelectModule }                      from '@angular/material/select';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { Subscription }                         from 'rxjs';
import { debounceTime, distinctUntilChanged, filter } from 'rxjs/operators';
import { Overlay }                              from '@angular/cdk/overlay';
import { OfferService }                         from '../services/offer.service';
import { OfferResponseDTO, OfferPageResponseDTO } from '../models/offer.model';
import { ConfirmDialogComponent }               from '../confirm-dialog/confirm-dialog.component';
import { EditOfferDialogComponent }             from '../edit-offer-dialog/edit-offer-dialog.component';
import { ReservationDialogComponent }           from '../reservation-dialog/reservation-dialog.component';
import { AuthService }                          from '../../../../auth/services/auth.service';

@Component({
  selector: 'app-offers-list',
  standalone: true,
  imports: [
    CommonModule, RouterModule, ReactiveFormsModule,
    MatIconModule, MatButtonModule,
    MatSnackBarModule, MatProgressSpinnerModule, MatTooltipModule,
    MatDialogModule, MatNativeDateModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatPaginatorModule,
  ],
  templateUrl: './offers-list.component.html',
  styleUrls:   ['./offers-list.component.scss'],
})
export class OffersListComponent implements OnInit, OnDestroy {

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  // ── Data ────────────────────────────────────────────────
  offers:        OfferResponseDTO[] = [];
  isLoading      = true;
  hasError       = false;

  // ── Pagination ──────────────────────────────────────────
  currentPage    = 0;
  pageSize       = 9;
  totalElements  = 0;
  totalPages     = 0;

  // ── Search & Filter ─────────────────────────────────────
  searchCtrl   = new FormControl('');
  statusCtrl   = new FormControl('ALL');

  readonly statusOptions = [
    { value: 'ALL',       label: 'All Statuses' },
    { value: 'ACTIVE',    label: 'Active' },
    { value: 'SOLD_OUT',  label: 'Sold Out' },
    { value: 'EXPIRED',   label: 'Expired' },
  ];

  private subs = new Subscription();

  constructor(
    private offerService: OfferService,
    private authService:  AuthService,
    private snackBar:     MatSnackBar,
    private dialog:       MatDialog,
    private router:       Router,
    private cdr:          ChangeDetectorRef,
    private overlay:      Overlay,
  ) {}

  // ── Role helpers ────────────────────────────────────────
  get isVendor(): boolean { return this.authService.isVendor(); }
  get isClient(): boolean { return this.authService.isClient(); }

  // ── Stats ───────────────────────────────────────────────
  get totalOffers()  { return this.totalElements; }
  get activeOffers() { return this.offers.filter(o => o.status === 'ACTIVE').length; }
  get avgDiscount(): number {
    if (!this.offers.length) return 0;
    const sum = this.offers.reduce((acc, o) =>
      acc + Math.round(((o.originalPrice - o.discountedPrice) / o.originalPrice) * 100), 0);
    return Math.round(sum / this.offers.length);
  }

  // ── Lifecycle ───────────────────────────────────────────

  ngOnInit(): void {
    // ✅ Reload on navigation (back from details)
    this.subs.add(
      this.router.events.pipe(filter(e => e instanceof NavigationEnd))
        .subscribe(() => this.resetAndLoad())
    );

    // ✅ AJAX search — debounce 400ms
    this.subs.add(
      this.searchCtrl.valueChanges.pipe(
        debounceTime(400),
        distinctUntilChanged()
      ).subscribe(() => this.resetAndLoad())
    );

    // ✅ Filter — reload immédiat
    this.subs.add(
      this.statusCtrl.valueChanges.subscribe(() => this.resetAndLoad())
    );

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
    this.hasError  = false;
    this.cdr.detectChanges();

    const search = this.searchCtrl.value ?? '';
    const status = this.statusCtrl.value ?? 'ALL';

    const request$ = this.isVendor
      ? this.offerService.getMyOffers(this.currentPage, this.pageSize, search, status)
      : this.offerService.getOffers(this.currentPage, this.pageSize, search, status);

    this.subs.add(
      request$.subscribe({
        next: (page: OfferPageResponseDTO) => {
          this.offers       = page.content;
          this.totalElements = page.totalElements;
          this.totalPages   = page.totalPages;
          this.isLoading    = false;
          this.cdr.detectChanges();
        },
        error: err => {
          this.hasError  = true;
          this.isLoading = false;
          this.cdr.detectChanges();
          console.error(err);
        },
      })
    );
  }

  // ✅ Pagination event
  onPageChange(event: PageEvent): void {
    this.currentPage = event.pageIndex;
    this.pageSize    = event.pageSize;
    this.loadOffers();
  }

  // ── Reserve dialog (CLIENT) ─────────────────────────────

  openReservationDialog(offer: OfferResponseDTO): void {
    const ref = this.dialog.open(ReservationDialogComponent, {
      width: '520px', maxWidth: '95vw', maxHeight: '90vh',
      panelClass: 'reservation-dialog-panel',
      data: offer, autoFocus: false,
    });
    ref.afterClosed().subscribe((confirmed: boolean) => {
      if (confirmed) this.loadOffers();
    });
  }

  // ── Edit dialog (VENDOR) ────────────────────────────────

  openEditDialog(offer: OfferResponseDTO): void {
    const ref = this.dialog.open(EditOfferDialogComponent, {
      width: '680px', maxWidth: '95vw', maxHeight: '90vh',
      panelClass: 'edit-offer-dialog-panel',
      data: offer, autoFocus: false, restoreFocus: false,
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
    });
    ref.afterClosed().subscribe((updated: OfferResponseDTO | null) => {
      if (updated) {
        this.offers = this.offers.map(o => o.id === updated.id ? updated : o);
        this.cdr.detectChanges();
      }
    });
  }

  // ── Delete (VENDOR) ─────────────────────────────────────

  confirmDelete(offer: OfferResponseDTO): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        title: 'Delete Offer',
        message: `Are you sure you want to delete "<strong>${offer.title}</strong>"? This action cannot be undone.`,
        confirmLabel: 'Delete', cancelLabel: 'Cancel',
      }
    });
    ref.afterClosed().subscribe(confirmed => {
      if (confirmed) this.deleteOffer(offer);
    });
  }

  private deleteOffer(offer: OfferResponseDTO): void {
    this.offerService.deleteOffer(offer.id).subscribe({
      next: () => {
        this.offers = this.offers.filter(o => o.id !== offer.id);
        this.totalElements = Math.max(0, this.totalElements - 1);
        this.cdr.detectChanges();
        this.snackBar.open(`✅ "${offer.title}" deleted successfully.`, 'Close', {
          duration: 4000, panelClass: ['snack-success'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
        });
      },
      error: () => {
        this.snackBar.open('❌ Error deleting offer. Please try again.', 'Close', {
          duration: 4000, panelClass: ['snack-error'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
        });
      },
    });
  }

  // ── Helpers ─────────────────────────────────────────────

  getDiscount(offer: OfferResponseDTO): number {
    return Math.round(
      ((offer.originalPrice - offer.discountedPrice) / offer.originalPrice) * 100
    );
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      ACTIVE: 'Active', SOLD_OUT: 'Sold Out',
      EXPIRED: 'Expired',
    };
    return map[status] ?? status;
  }

  getCategoryIcon(category: string): string {
    const map: Record<string, string> = {
      BAKERY: 'bakery_dining', PASTRY: 'cake',
      RESTAURANT: 'restaurant', SUPERMARKET: 'local_grocery_store',
      FRUITS_VEGETABLES: 'eco',
    };
    return map[category] ?? 'category';
  }

  formatTime(dt: string): string {
    if (!dt) return '—';
    return new Date(dt).toLocaleString('fr-FR', {
      day: '2-digit', month: 'short',
      hour: '2-digit', minute: '2-digit',
      timeZone: 'Africa/Tunis',
    });
  }

  trackById(_: number, offer: OfferResponseDTO): number {
    return offer.id;
  }
}