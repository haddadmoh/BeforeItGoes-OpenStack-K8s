import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule }        from '@angular/common';
import { RouterModule }        from '@angular/router';
import { MatIconModule }       from '@angular/material/icon';
import { MatButtonModule }     from '@angular/material/button';
import { MatChipsModule }      from '@angular/material/chips';
import { MatTableModule }      from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule }    from '@angular/material/tooltip';
import { MatDividerModule }    from '@angular/material/divider';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatNativeDateModule } from '@angular/material/core';
import { ReservationService }  from '../offers/services/reservation.service';
import { ReservationResponseDTO } from '../offers/models/reservation.model';
import { AuthService }         from '../../../auth/services/auth.service';
import { EditReservationDialogComponent } from './edit-reservation-dialog/edit-reservation-dialog.component';
import { ConfirmDialogComponent }         from '../offers/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-reservations',
  standalone: true,
  imports: [
    CommonModule, RouterModule,
    MatIconModule, MatButtonModule, MatChipsModule,
    MatTableModule, MatProgressSpinnerModule,
    MatSnackBarModule, MatTooltipModule, MatDividerModule,
    MatDialogModule, MatNativeDateModule,
  ],
  templateUrl: './reservations.component.html',
  styleUrls:   ['./reservations.component.scss'],
})
export class ReservationsComponent implements OnInit {

  reservations: ReservationResponseDTO[] = [];
  isLoading       = true;
  hasError        = false;
  actionLoadingId: number | null = null;

  // Colonnes selon le rôle
  clientColumns = ['offerTitle', 'quantity', 'totalPrice', 'pickupTime', 'reservationDate', 'status', 'actions'];
  vendorColumns = ['offerTitle', 'clientName', 'quantity', 'totalPrice', 'pickupTime', 'reservationDate', 'status', 'actions'];

  constructor(
    private reservationService: ReservationService,
    private authService:        AuthService,
    private snackBar:           MatSnackBar,
    private dialog:             MatDialog,
    private cdr:                ChangeDetectorRef,
  ) {}

  // ── Role helpers ────────────────────────────────────────
  get isVendor(): boolean { return this.authService.isVendor(); }
  get isClient(): boolean { return this.authService.isClient(); }
  get displayedColumns(): string[] {
    return this.isVendor ? this.vendorColumns : this.clientColumns;
  }

  // ── Stats ───────────────────────────────────────────────
  get totalCount()     { return this.reservations.length; }
  get pendingCount()   { return this.reservations.filter(r => r.status === 'PENDING').length; }
  get confirmedCount() { return this.reservations.filter(r => r.status === 'CONFIRMED').length; }
  get totalAmount(): number {
    return Math.round(
      this.reservations
        .filter(r => r.status !== 'CANCELLED' && r.status !== 'EXPIRED')
        .reduce((acc, r) => acc + r.totalPrice, 0) * 100
    ) / 100;
  }

  // ── Lifecycle ───────────────────────────────────────────
  ngOnInit(): void { this.loadReservations(); }

  // ── Load selon le rôle ──────────────────────────────────
  loadReservations(): void {
    this.isLoading = true;
    this.hasError  = false;
    this.cdr.detectChanges();

    const request$ = this.isVendor
      ? this.reservationService.getVendorReservations()
      : this.reservationService.getMyReservations();

    request$.subscribe({
      next: data => {
        this.reservations = data;
        this.isLoading    = false;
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

  // ── ✅ EDIT (CLIENT) ────────────────────────────────────
  openEditDialog(res: ReservationResponseDTO): void {
    const ref = this.dialog.open(EditReservationDialogComponent, {
      width:      '500px',
      maxWidth:   '95vw',
      maxHeight:  '90vh',
      panelClass: 'edit-reservation-dialog-panel',
      data:       res,
      autoFocus:  false,
    });

    ref.afterClosed().subscribe((result: ReservationResponseDTO | { error: string } | null) => {
      if (!result) return;

      if ('error' in result) {
        // Erreur retournée par le dialog
        this.snackBar.open(`❌ ${result.error}`, 'Close', {
          duration: 5000, panelClass: ['snack-error'],
          horizontalPosition: 'right', verticalPosition: 'top',
        });
        return;
      }

      // ✅ Mise à jour locale
      this.reservations = this.reservations.map(r =>
        r.id === result.id ? { ...result } : r
      );
      this.cdr.detectChanges();

      this.snackBar.open('✅ Reservation updated successfully!', 'Close', {
        duration: 4000, panelClass: ['snack-success'],
        horizontalPosition: 'right', verticalPosition: 'top',
      });
    });
  }

  // ── ✅ DELETE (CLIENT) ──────────────────────────────────
  confirmDelete(res: ReservationResponseDTO): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        title:        'Delete Reservation',
        message:      `Are you sure you want to delete your reservation for <strong>${res.offerTitle}</strong>? This action cannot be undone.`,
        confirmLabel: 'Delete',
        cancelLabel:  'Cancel',
      }
    });

    ref.afterClosed().subscribe(confirmed => {
      if (confirmed) this.deleteReservation(res);
    });
  }

  private deleteReservation(res: ReservationResponseDTO): void {
    this.actionLoadingId = res.id;
    this.cdr.detectChanges();

    this.reservationService.deleteReservation(res.id).subscribe({
      next: () => {
        this.actionLoadingId = null;
        this.reservations = this.reservations.filter(r => r.id !== res.id);
        this.cdr.detectChanges();
        this.snackBar.open('✅ Reservation deleted.', 'Close', {
          duration: 4000, panelClass: ['snack-success'],
          horizontalPosition: 'right', verticalPosition: 'top',
        });
      },
      error: err => {
        this.actionLoadingId = null;
        const msg = err?.error?.message ?? '❌ Error deleting reservation.';
        this.snackBar.open(msg, 'Close', {
          duration: 5000, panelClass: ['snack-error'],
          horizontalPosition: 'right', verticalPosition: 'top',
        });
        this.cdr.detectChanges();
      }
    });
  }

  // ── Workflow VENDOR ─────────────────────────────────────
  confirm(res: ReservationResponseDTO): void {
    this.actionLoadingId = res.id;
    this.reservationService.confirmReservation(res.id).subscribe({
      next: updated => {
        this.actionLoadingId = null;
        this.reservations = this.reservations.map(r => r.id === updated.id ? { ...updated } : r);
        this.cdr.detectChanges();
        this.snackBar.open('✅ Reservation confirmed!', 'Close', {
          duration: 3000, panelClass: ['snack-success'],
          horizontalPosition: 'right', verticalPosition: 'top',
        });
      },
      error: err => {
        this.actionLoadingId = null;
        this.snackBar.open(err?.error?.message ?? '❌ Error.', 'Close', {
          duration: 4000, panelClass: ['snack-error'],
          horizontalPosition: 'right', verticalPosition: 'top',
        });
        this.cdr.detectChanges();
      }
    });
  }

  cancel(res: ReservationResponseDTO): void {
    this.actionLoadingId = res.id;
    this.reservationService.cancelReservation(res.id).subscribe({
      next: updated => {
        this.actionLoadingId = null;
        this.reservations = this.reservations.map(r => r.id === updated.id ? { ...updated } : r);
        this.cdr.detectChanges();
        this.snackBar.open('✅ Reservation cancelled.', 'Close', {
          duration: 3000, panelClass: ['snack-success'],
          horizontalPosition: 'right', verticalPosition: 'top',
        });
      },
      error: err => {
        this.actionLoadingId = null;
        this.snackBar.open(err?.error?.message ?? '❌ Error.', 'Close', {
          duration: 4000, panelClass: ['snack-error'],
          horizontalPosition: 'right', verticalPosition: 'top',
        });
        this.cdr.detectChanges();
      }
    });
  }

  collect(res: ReservationResponseDTO): void {
    this.actionLoadingId = res.id;
    this.reservationService.collectReservation(res.id).subscribe({
      next: updated => {
        this.actionLoadingId = null;
        this.reservations = this.reservations.map(r => r.id === updated.id ? { ...updated } : r);
        this.cdr.detectChanges();
        this.snackBar.open('✅ Marked as collected!', 'Close', {
          duration: 3000, panelClass: ['snack-success'],
          horizontalPosition: 'right', verticalPosition: 'top',
        });
      },
      error: err => {
        this.actionLoadingId = null;
        this.snackBar.open(err?.error?.message ?? '❌ Error.', 'Close', {
          duration: 4000, panelClass: ['snack-error'],
          horizontalPosition: 'right', verticalPosition: 'top',
        });
        this.cdr.detectChanges();
      }
    });
  }

  // ── Helpers ─────────────────────────────────────────────
  canEdit(res: ReservationResponseDTO): boolean {
    return this.isClient &&
           (res.status === 'PENDING' || res.status === 'CONFIRMED');
  }

  canDelete(res: ReservationResponseDTO): boolean {
    return this.isClient &&
           res.status !== 'COLLECTED';
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      PENDING: 'Pending', CONFIRMED: 'Confirmed',
      CANCELLED: 'Cancelled', COLLECTED: 'Collected', EXPIRED: 'Expired',
    };
    return map[status] ?? status;
  }

  getStatusIcon(status: string): string {
    const map: Record<string, string> = {
      PENDING: 'hourglass_empty', CONFIRMED: 'check_circle',
      CANCELLED: 'cancel', COLLECTED: 'shopping_bag', EXPIRED: 'schedule',
    };
    return map[status] ?? 'circle';
  }

  formatDate(dt: string): string {
    if (!dt) return '—';
    return new Date(dt).toLocaleString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
      timeZone: 'Africa/Tunis',
    });
  }

  formatDateShort(dt: string): string {
    if (!dt) return '—';
    return new Date(dt).toLocaleDateString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric',
      timeZone: 'Africa/Tunis',
    });
  }

  isActionLoading(id: number): boolean {
    return this.actionLoadingId === id;
  }

  trackById(_: number, r: ReservationResponseDTO): number { return r.id; }
}