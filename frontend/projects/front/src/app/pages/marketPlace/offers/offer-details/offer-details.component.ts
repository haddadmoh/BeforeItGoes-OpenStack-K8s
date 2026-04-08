import { ChangeDetectorRef, Component, OnInit, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatNativeDateModule } from '@angular/material/core';
import { OfferService } from '../services/offer.service';
import { OfferResponseDTO } from '../models/offer.model';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { EditOfferDialogComponent } from '../edit-offer-dialog/edit-offer-dialog.component';
import { OfferItemsComponent } from '../offer-items/offer-items.component';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-offer-details',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatIconModule,
    MatButtonModule,
    MatDividerModule,
    MatSnackBarModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    MatNativeDateModule,
    OfferItemsComponent,
  ],
  templateUrl: './offer-details.component.html',
  styleUrls: ['./offer-details.component.scss'],
})
export class OfferDetailsComponent implements OnInit {
  offer: OfferResponseDTO | null = null;
  isLoading = true;
  hasError = false;

  // ✅ Tab actif : 'info' | 'items'
  activeTab: 'info' | 'items' = 'info';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private offerService: OfferService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
    @Inject(MatDialog) private dialog: MatDialog,
    @Inject(MatSnackBar) private snackBar: MatSnackBar,
  ) {}

  // ── Role getters ────────────────────────────────────────
  get isVendor(): boolean {
    return this.authService.currentRole() === 'VENDOR';
  }
  get isClient(): boolean {
    return this.authService.currentRole() === 'CLIENT';
  }

  // ── Lifecycle ───────────────────────────────────────────

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.router.navigate(['/offers']);
      return;
    }
    this.loadOffer(id);
  }

  // ── Load ────────────────────────────────────────────────

  private loadOffer(id: number): void {
    this.isLoading = true;
    this.hasError = false;
    this.cdr.detectChanges();

    this.offerService.getOfferById(id).subscribe({
      next: (offer) => {
        this.offer = { ...offer };
        this.isLoading = false;
        // ✅ setTimeout force Angular à re-rendre après le chargement
        setTimeout(() => this.cdr.detectChanges(), 0);
      },
      error: (err) => {
        this.hasError = true;
        this.isLoading = false;
        this.cdr.detectChanges();
        console.error(err);
      },
    });
  }

  // ── ✅ Changer de tab + forcer la détection ───────────────

  setTab(tab: 'info' | 'items'): void {
    this.activeTab = tab;
    // setTimeout évite ExpressionChangedAfterItHasBeenCheckedError
    setTimeout(() => this.cdr.detectChanges(), 0);
  }

  // ── Helpers ─────────────────────────────────────────────

  getDiscount(): number {
    if (!this.offer) return 0;
    return Math.round(
      ((this.offer.originalPrice - this.offer.discountedPrice) / this.offer.originalPrice) * 100,
    );
  }

  formatTnd(value: number): string {
    const cleanValue = Number(value);
    return `${cleanValue} TND`;
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      ACTIVE: 'Active',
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

  formatDate(dt: string): string {
    if (!dt) return '—';
    return new Date(dt).toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Africa/Tunis',
    });
  }

  formatDateShort(dt: string): string {
    if (!dt) return '—';
    return new Date(dt).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Africa/Tunis',
    });
  }

  // ── Edit ────────────────────────────────────────────────

  openEditDialog(): void {
    if (!this.offer) return;

    const ref = this.dialog.open(EditOfferDialogComponent, {
      width: '680px',
      maxWidth: '95vw',
      maxHeight: '90vh',
      panelClass: 'edit-offer-dialog-panel',
      data: this.offer,
      autoFocus: false,
    });

    ref.afterClosed().subscribe((updated: OfferResponseDTO | null) => {
      if (updated) {
        this.offer = { ...updated };
        this.cdr.detectChanges();
        this.snackBar.open('✅ Offer updated successfully!', 'Close', {
          duration: 4000,
          panelClass: ['snack-success'],
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
      }
    });
  }

  // ── Delete ───────────────────────────────────────────────

  confirmDelete(): void {
    if (!this.offer) return;

    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        title: 'Delete Offer',
        message: `Are you sure you want to delete "<strong>${this.offer.title}</strong>"? This action cannot be undone.`,
        confirmLabel: 'Delete',
        cancelLabel: 'Cancel',
      },
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (confirmed) this.deleteOffer();
    });
  }

  private deleteOffer(): void {
    if (!this.offer) return;

    this.offerService.deleteOffer(this.offer.id).subscribe({
      next: () => {
        this.snackBar.open('✅ Offer deleted successfully.', 'Close', {
          duration: 4000,
          panelClass: ['snack-success'],
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
        this.router.navigate(['/offers']);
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
}
