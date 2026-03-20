import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule }                       from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { MatIconModule }                      from '@angular/material/icon';
import { MatButtonModule }                    from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule }     from '@angular/material/snack-bar';
import { MatProgressSpinnerModule }           from '@angular/material/progress-spinner';
import { MatTooltipModule }                   from '@angular/material/tooltip';
import { MatDialog, MatDialogModule }         from '@angular/material/dialog';
import { MatNativeDateModule }                from '@angular/material/core';
import { Subscription }                       from 'rxjs';
import { filter }                             from 'rxjs/operators';
import { Overlay }                            from '@angular/cdk/overlay';
import { OfferService }                       from '../services/offer.service';
import { OfferResponseDTO }                   from '../models/offer.model';
import { ConfirmDialogComponent }             from '../confirm-dialog/confirm-dialog.component';
import { EditOfferDialogComponent }           from '../edit-offer-dialog/edit-offer-dialog.component';
import { ReservationDialogComponent }         from '../reservation-dialog/reservation-dialog.component';
import { AuthService }                        from '../../../../auth/services/auth.service';

@Component({
  selector: 'app-offers-list',
  standalone: true,
  imports: [
    CommonModule, RouterModule, MatIconModule, MatButtonModule,
    MatSnackBarModule, MatProgressSpinnerModule, MatTooltipModule,
    MatDialogModule, MatNativeDateModule,
  ],
  templateUrl: './offers-list.component.html',
  styleUrls:   ['./offers-list.component.scss'],
})
export class OffersListComponent implements OnInit, OnDestroy {

  offers: OfferResponseDTO[] = [];
  isLoading = true;
  hasError  = false;

  private routerSub!: Subscription;

  // ── Role helpers ────────────────────────────────────────
  get isVendor(): boolean { return this.authService.isVendor(); }
  get isClient(): boolean { return this.authService.isClient(); }

  // ── Stats ───────────────────────────────────────────────
  get totalOffers()  { return this.offers.length; }
  get activeOffers() { return this.offers.filter(o => o.status === 'ACTIVE').length; }
  get avgDiscount() {
    if (!this.offers.length) return 0;
    const avg = this.offers.reduce((acc, o) =>
      acc + Math.round(((o.originalPrice - o.discountedPrice) / o.originalPrice) * 100), 0
    ) / this.offers.length;
    return Math.round(avg);
  }

  constructor(
    private offerService: OfferService,
    private authService:  AuthService,
    private snackBar:     MatSnackBar,
    private dialog:       MatDialog,
    private router:       Router,
    private cdr:          ChangeDetectorRef,
    private overlay:      Overlay
  ) {}

  // ── Lifecycle ───────────────────────────────────────────

  ngOnInit(): void {
    this.routerSub = this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe(() => this.loadOffers());
    this.loadOffers();
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
  }

  // ── Load — selon le rôle ────────────────────────────────

  loadOffers(): void {
    this.isLoading = true;
    this.hasError  = false;
    this.cdr.detectChanges();

    const request$ = this.isVendor
      ? this.offerService.getMyOffers()
      : this.offerService.getAllOffers();

    request$.subscribe({
      next: data => {
        this.offers    = data;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: err => {
        this.hasError  = true;
        this.isLoading = false;
        this.cdr.detectChanges();
        console.error(err);
      },
    });
  }

  // ── Reserve dialog (CLIENT uniquement) ──────────────────

  openReservationDialog(offer: OfferResponseDTO): void {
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
        // Recharger la liste pour mettre à jour le stock
        this.loadOffers();
      }
    });
  }

  // ── Edit dialog (VENDOR uniquement) ─────────────────────

  openEditDialog(offer: OfferResponseDTO): void {
    const ref = this.dialog.open(EditOfferDialogComponent, {
      width:          '680px',
      maxWidth:       '95vw',
      maxHeight:      '90vh',
      panelClass:     'edit-offer-dialog-panel',
      data:           offer,
      autoFocus:      false,
      restoreFocus:   false,
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
    });

    ref.afterClosed().subscribe((updated: OfferResponseDTO | null) => {
      if (updated) {
        this.offers = this.offers.map(o => o.id === updated.id ? updated : o);
        this.cdr.detectChanges();
      }
    });
  }

  // ── Helpers ─────────────────────────────────────────────

  getDiscount(offer: OfferResponseDTO): number {
    return Math.round(((offer.originalPrice - offer.discountedPrice) / offer.originalPrice) * 100);
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      ACTIVE: 'Active', SOLD_OUT: 'Sold Out', EXPIRED: 'Expired',
    };
    return map[status] ?? status;
  }

  getCategoryIcon(category: string): string {
    const map: Record<string, string> = {
      BAKERY:            'bakery_dining',
      PASTRY:            'cake',
      RESTAURANT:        'restaurant',
      SUPERMARKET:       'local_grocery_store',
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

  // ── Delete (VENDOR uniquement) ──────────────────────────

  confirmDelete(offer: OfferResponseDTO): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        title:        'Delete Offer',
        message:      `Are you sure you want to delete "<strong>${offer.title}</strong>"? This action cannot be undone.`,
        confirmLabel: 'Delete',
        cancelLabel:  'Cancel',
      }
    });
    ref.afterClosed().subscribe(confirmed => {
      if (confirmed) this.deleteOffer(offer);
    });
  }

  private deleteOffer(offer: OfferResponseDTO): void {
    this.offerService.deleteOffer(offer.id).subscribe({
      next: () => {
        this.offers = [...this.offers.filter(o => o.id !== offer.id)];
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

  trackById(_: number, offer: OfferResponseDTO): number {
    return offer.id;
  }
}