import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule }                       from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { MatIconModule }                      from '@angular/material/icon';
import { MatButtonModule }                    from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule }     from '@angular/material/snack-bar';
import { MatProgressSpinnerModule }           from '@angular/material/progress-spinner';
import { MatTooltipModule }                   from '@angular/material/tooltip';
import { MatDialog, MatDialogModule }         from '@angular/material/dialog';
import { Subscription }                       from 'rxjs';
import { filter }                             from 'rxjs/operators';
import { OfferService }                       from '../services/offer.service';
import { OfferResponseDTO }                   from '../models/offer.model';
import { ConfirmDialogComponent }             from '../confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-offers-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatIconModule,
    MatButtonModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDialogModule,
  ],
  templateUrl: './offers-list.component.html',
  styleUrls:  ['./offers-list.component.scss']
})
export class OffersListComponent implements OnInit, OnDestroy {

  offers: OfferResponseDTO[] = [];
  isLoading = true;
  hasError  = false;

  private routerSub!: Subscription;

  // ── Stats ───────────────────────────────────────────────
  get totalOffers()   { return this.offers.length; }
  get activeOffers()  { return this.offers.filter(o => o.status === 'ACTIVE').length; }
  get soldOutOffers() { return this.offers.filter(o => o.status === 'SOLD_OUT').length; }
  get avgDiscount() {
    if (!this.offers.length) return 0;
    const avg = this.offers.reduce((acc, o) => {
      return acc + Math.round(((o.originalPrice - o.discountedPrice) / o.originalPrice) * 100);
    }, 0) / this.offers.length;
    return Math.round(avg);
  }

  constructor(
    private offerService: OfferService,
    private snackBar:     MatSnackBar,
    private dialog:       MatDialog,
    private router:       Router,
    private cdr:          ChangeDetectorRef
  ) {}

  // ── Lifecycle ───────────────────────────────────────────

  ngOnInit(): void {
    this.routerSub = this.router.events.pipe(
      filter(e => e instanceof NavigationEnd)
    ).subscribe(() => this.loadOffers());

    this.loadOffers();
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
  }

  // ── Load ────────────────────────────────────────────────

  loadOffers(): void {
    this.isLoading = true;
    this.hasError  = false;
    this.cdr.detectChanges();

    this.offerService.getAllOffers().subscribe({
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
    });
  }

  // ── Delete ──────────────────────────────────────────────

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
        // ✅ Même design que "Offer published successfully!"
        this.snackBar.open(`✅ "${offer.title}" deleted successfully.`, 'Close', {
          duration:           4000,
          panelClass:         ['snack-success'],
        });
      },
      error: () => {
        this.snackBar.open('❌ Error deleting offer. Please try again.', 'Close', {
          duration:           4000,
          panelClass:         ['snack-error'],
        });
      }
    });
  }

  // ── Track ───────────────────────────────────────────────

  trackById(_: number, offer: OfferResponseDTO): number {
    return offer.id;
  }
}