import {
  Component, OnInit, OnDestroy, ChangeDetectorRef, ViewChild
} from '@angular/core';
import { CommonModule }             from '@angular/common';
import { RouterModule, Router }     from '@angular/router';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { MatIconModule }            from '@angular/material/icon';
import { MatButtonModule }          from '@angular/material/button';
import { MatChipsModule }           from '@angular/material/chips';
import { MatTableModule }           from '@angular/material/table';
import { MatFormFieldModule }       from '@angular/material/form-field';
import { MatInputModule }           from '@angular/material/input';
import { MatSelectModule }          from '@angular/material/select';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule }         from '@angular/material/tooltip';
import { MatDividerModule }         from '@angular/material/divider';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatNativeDateModule }      from '@angular/material/core';
import { Subscription }             from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ReservationService }       from '../offers/services/reservation.service';
import {
  ReservationResponseDTO,
  ReservationPageResponseDTO,
} from '../offers/models/reservation.model';
import { AuthService }              from 'src/app/core/services/auth.service';
import { DeliveryService }          from '../delivery/delivery.service';
import {
  ReservationStatusWsService,
  ReservationStatusEvent,
} from './reservation-status-ws.service';
import { EditReservationDialogComponent } from './edit-reservation-dialog/edit-reservation-dialog.component';
import { ConfirmDialogComponent }   from '../offers/confirm-dialog/confirm-dialog.component';
import { ReviewDialogComponent, ReviewDialogData } from '../reviews/review-dialog/review-dialog.component';
import { ReviewService }            from '../reviews/review.service';
import { AiPanelComponent }         from '../offers/ai-panel/ai-panel.component';
import { AiEtaRequest }             from '../offers/services/ai.service';

@Component({
  selector: 'app-reservations',
  standalone: true,
  imports: [
    CommonModule, RouterModule, ReactiveFormsModule,
    MatIconModule, MatButtonModule, MatChipsModule,
    MatTableModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatPaginatorModule, MatProgressSpinnerModule,
    MatSnackBarModule, MatTooltipModule, MatDividerModule,
    MatDialogModule, MatNativeDateModule,
    AiPanelComponent,
  ],
  templateUrl: './reservations.component.html',
  styleUrls:   ['./reservations.component.scss'],
})
export class ReservationsComponent implements OnInit, OnDestroy {

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  reservations:    ReservationResponseDTO[] = [];
  isLoading        = true;
  hasError         = false;
  actionLoadingId: number | null = null;
  reviewedIds      = new Set<number>();

  currentPage   = 0;
  pageSize      = 9;
  totalElements = 0;
  totalPages    = 0;

  searchCtrl = new FormControl('');
  statusCtrl = new FormControl('ALL');

  readonly statusOptions = [
    { value: 'ALL',       label: 'All Statuses' },
    { value: 'PENDING',   label: 'Pending' },
    { value: 'CONFIRMED', label: 'Confirmed' },
    { value: 'CANCELLED', label: 'Cancelled' },
    { value: 'COLLECTED', label: 'Collected' },
    { value: 'EXPIRED',   label: 'Expired' },
  ];

  // ✅ Colonne payment ajoutée
  readonly clientColumns = [
    'offerTitle', 'quantity', 'totalPrice',
    'pickupTime', 'reservationDate', 'status', 'payment', 'actions'
  ];
  readonly vendorColumns = [
    'offerTitle', 'clientName', 'quantity', 'totalPrice',
    'pickupTime', 'reservationDate', 'status', 'payment', 'actions'
  ];

  private subs = new Subscription();

  constructor(
    private reservationService:    ReservationService,
    private deliveryService:       DeliveryService,
    private authService:           AuthService,
    private snackBar:              MatSnackBar,
    private dialog:                MatDialog,
    private router:                Router,
    private cdr:                   ChangeDetectorRef,
    private reservationStatusWs:   ReservationStatusWsService,
    private reviewService:         ReviewService,
  ) {}

  get isVendor(): boolean { return this.authService.isVendor(); }
  get isClient(): boolean { return this.authService.isClient(); }
  get currentUserId(): number | null { return this.authService.session()?.userId ?? null; }

  get firstConfirmedReservationId(): number | null {
    const confirmed = this.reservations.find(r => r.status === 'CONFIRMED');
    return confirmed?.id ?? null;
  }

  get defaultEtaRequest(): AiEtaRequest | null {
    const r = this.reservations.find(r => r.status === 'CONFIRMED' || r.status === 'PENDING');
    if (!r) return null;
    return {
      // Origin  : Tunis centre (typical vendor / restaurant area)
      originLat:      36.8190,
      originLng:      10.1658,
      // Destination : Ariana (~6 km north-east, typical client suburb)
      destinationLat: 36.8625,
      destinationLng: 10.1956,
      preparationMinutes: 15,
    };
  }
  get displayedColumns(): string[] {
    return this.isVendor ? this.vendorColumns : this.clientColumns;
  }

  get totalCount()     { return this.totalElements; }
  get pendingCount()   { return this.reservations.filter(r => r.status === 'PENDING').length; }
  get confirmedCount() { return this.reservations.filter(r => r.status === 'CONFIRMED').length; }
  get totalAmount(): number {
    return Math.round(
      this.reservations
        .filter(r => r.status !== 'CANCELLED' && r.status !== 'EXPIRED')
        .reduce((acc, r) => acc + r.totalPrice, 0) * 100
    ) / 100;
  }

  ngOnInit(): void {
    this.subs.add(
      this.searchCtrl.valueChanges.pipe(
        debounceTime(400), distinctUntilChanged()
      ).subscribe(() => this.resetAndLoad())
    );
    this.subs.add(
      this.statusCtrl.valueChanges.subscribe(() => this.resetAndLoad())
    );
    this.loadReservations();

    // ── WebSocket : mise à jour live du statut ─────────────────────────────
    if (this.isClient) {
      this.reservationStatusWs.connect();
      this.subs.add(
        this.reservationStatusWs.onStatusChange().subscribe(
          (event: ReservationStatusEvent) => this.applyStatusUpdate(event)
        )
      );
    }
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    this.reservationStatusWs.disconnect();
  }

  /** Met à jour le statut d'une réservation dans la liste sans recharger */
  private applyStatusUpdate(event: ReservationStatusEvent): void {
    const idx = this.reservations.findIndex(r => r.id === event.reservationId);
    if (idx === -1) return; // pas dans la page courante

    this.reservations = this.reservations.map(r =>
      r.id === event.reservationId ? { ...r, status: event.newStatus } : r
    );
    this.cdr.detectChanges();

    this.snackBar.open(
      `🔄 ${event.offerTitle} → ${this.getStatusLabel(event.newStatus)}`,
      'OK',
      { duration: 4000, panelClass: ['snack-info'],
        horizontalPosition: 'right', verticalPosition: 'bottom' }
    );
  }

  resetAndLoad(): void {
    this.currentPage = 0;
    if (this.paginator) this.paginator.firstPage();
    this.loadReservations();
  }

  loadReservations(): void {
    this.isLoading = true;
    this.hasError  = false;
    this.cdr.detectChanges();

    const search = this.searchCtrl.value ?? '';
    const status = this.statusCtrl.value ?? 'ALL';

    const request$ = this.isVendor
      ? this.reservationService.getVendorReservations(
          this.currentPage, this.pageSize, search, status)
      : this.reservationService.getMyReservations(
          this.currentPage, this.pageSize, search, status);

    this.subs.add(
      request$.subscribe({
        next: (page: ReservationPageResponseDTO) => {
          this.reservations  = page.content;
          this.totalElements = page.totalElements;
          this.totalPages    = page.totalPages;
          this.isLoading     = false;
          this.cdr.detectChanges();
          if (this.isClient) this.loadReviewedStatus(page.content);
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

  onPageChange(event: PageEvent): void {
    this.currentPage = event.pageIndex;
    this.pageSize    = event.pageSize;
    this.loadReservations();
  }

  goToPayment(res: ReservationResponseDTO): void {
    this.router.navigate(['/payment', res.id]);
  }

  goToDelivery(res: ReservationResponseDTO): void {
    if (!res.deliveryId) return;
    this.router.navigate(['/delivery', res.deliveryId]);
  }

  canPay(res: ReservationResponseDTO): boolean {
    return this.isClient &&
      (res.status === 'PENDING' || res.status === 'CONFIRMED') &&
      res.paymentStatus !== 'PAID';  // ✅ cacher si déjà payé
  }

  // ── ✅ Helpers paiement ──────────────────────────────────

  canTrackDelivery(res: ReservationResponseDTO): boolean {
    return res.status === 'CONFIRMED' && !!res.deliveryId;
  }

  canRetryDeliveryAssignment(res: ReservationResponseDTO): boolean {
    return this.isVendor && res.status === 'CONFIRMED' && !res.deliveryId;
  }

  retryDeliveryAssignment(res: ReservationResponseDTO): void {
    this.actionLoadingId = res.id;
    this.deliveryService.assignAutomatically(res.id).subscribe({
      next: delivery => {
        this.actionLoadingId = null;
        this.reservations = this.reservations.map(r =>
          r.id === res.id
            ? { ...r, deliveryId: delivery.id, deliveryStatus: delivery.status }
            : r
        );
        this.cdr.detectChanges();
        this.snackBar.open('Delivery assigned successfully.', 'Close', {
          duration: 3500, panelClass: ['snack-success'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
        });
      },
      error: err => {
        this.actionLoadingId = null;
        this.snackBar.open(err?.error?.message ?? 'Delivery assignment failed.', 'Close', {
          duration: 5000, panelClass: ['snack-error'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
        });
        this.cdr.detectChanges();
      }
    });
  }

  getPaymentStatusLabel(r: ReservationResponseDTO): string {
    if (!r.paymentStatus) return '—';
    const map: Record<string, string> = {
      PAID:    'Paid',
      PENDING: 'Unpaid',
      FAILED:  'Failed',
    };
    return map[r.paymentStatus] ?? r.paymentStatus;
  }

  getPaymentStatusIcon(r: ReservationResponseDTO): string {
    if (!r.paymentStatus) return 'help_outline';
    const map: Record<string, string> = {
      PAID:    'check_circle',
      PENDING: 'schedule',
      FAILED:  'cancel',
    };
    return map[r.paymentStatus] ?? 'help_outline';
  }

  getPaymentMethodIcon(r: ReservationResponseDTO): string {
    if (r.paymentMethod === 'CARD') return 'credit_card';
    if (r.paymentMethod === 'CASH') return 'payments';
    return 'help_outline';
  }

  // ── Edit ────────────────────────────────────────────────

  openEditDialog(res: ReservationResponseDTO): void {
    const ref = this.dialog.open(EditReservationDialogComponent, {
      width: '500px', maxWidth: '95vw', maxHeight: '90vh',
      panelClass: 'edit-reservation-dialog-panel',
      data: res, autoFocus: false,
    });

    ref.afterClosed().subscribe((result: ReservationResponseDTO | { error: string } | null) => {
      if (!result) return;
      if ('error' in result) {
        this.snackBar.open(`❌ ${result.error}`, 'Close', {
          duration: 5000, panelClass: ['snack-error'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
        });
        return;
      }
      this.reservations = this.reservations.map(r =>
        r.id === result.id ? { ...result } : r
      );
      this.cdr.detectChanges();
      this.snackBar.open('✅ Reservation updated successfully!', 'Close', {
        duration: 4000, panelClass: ['snack-success'],
        horizontalPosition: 'right', verticalPosition: 'bottom',
      });
    });
  }

  // ── Delete ───────────────────────────────────────────────

  confirmDelete(res: ReservationResponseDTO): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        title: 'Delete Reservation',
        message: `Are you sure you want to delete your reservation for <strong>${res.offerTitle}</strong>?`,
        confirmLabel: 'Delete', cancelLabel: 'Cancel',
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
        this.totalElements = Math.max(0, this.totalElements - 1);
        this.cdr.detectChanges();
        this.snackBar.open('✅ Reservation deleted.', 'Close', {
          duration: 4000, panelClass: ['snack-success'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
        });
      },
      error: err => {
        this.actionLoadingId = null;
        const msg = err?.error?.message ?? '❌ Error deleting reservation.';
        this.snackBar.open(msg, 'Close', {
          duration: 5000, panelClass: ['snack-error'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
        });
        this.cdr.detectChanges();
      }
    });
  }

  // ── VENDOR workflow ─────────────────────────────────────

  confirm(res: ReservationResponseDTO): void {
    this.actionLoadingId = res.id;
    this.reservationService.confirmReservation(res.id).subscribe({
      next: updated => {
        this.actionLoadingId = null;
        this.reservations = this.reservations.map(r =>
          r.id === updated.id ? { ...updated } : r);
        this.cdr.detectChanges();
        this.snackBar.open('✅ Reservation confirmed!', 'Close', {
          duration: 3000, panelClass: ['snack-success'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
        });
      },
      error: err => {
        this.actionLoadingId = null;
        this.snackBar.open(err?.error?.message ?? '❌ Error.', 'Close', {
          duration: 4000, panelClass: ['snack-error'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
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
        this.reservations = this.reservations.map(r =>
          r.id === updated.id ? { ...updated } : r);
        this.cdr.detectChanges();
        this.snackBar.open('✅ Reservation cancelled.', 'Close', {
          duration: 3000, panelClass: ['snack-success'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
        });
      },
      error: err => {
        this.actionLoadingId = null;
        this.snackBar.open(err?.error?.message ?? '❌ Error.', 'Close', {
          duration: 4000, panelClass: ['snack-error'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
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
        this.reservations = this.reservations.map(r =>
          r.id === updated.id ? { ...updated } : r);
        this.cdr.detectChanges();
        this.snackBar.open('✅ Marked as collected!', 'Close', {
          duration: 3000, panelClass: ['snack-success'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
        });
      },
      error: err => {
        this.actionLoadingId = null;
        this.snackBar.open(err?.error?.message ?? '❌ Error.', 'Close', {
          duration: 4000, panelClass: ['snack-error'],
          horizontalPosition: 'right', verticalPosition: 'bottom',
        });
        this.cdr.detectChanges();
      }
    });
  }

  // ── Helpers ─────────────────────────────────────────────

  canEdit(res: ReservationResponseDTO): boolean {
    return this.isClient && res.status === 'PENDING';
  }

  canDelete(res: ReservationResponseDTO): boolean {
    return this.isClient && res.status !== 'COLLECTED';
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

  private loadReviewedStatus(reservations: ReservationResponseDTO[]): void {
    const collected = reservations.filter(r => r.status === 'COLLECTED');
    collected.forEach(r => {
      this.reviewService.hasReviewed(r.offerId).subscribe({
        next: reviewed => {
          if (reviewed) {
            this.reviewedIds.add(r.id);
            this.cdr.detectChanges();
          }
        },
        error: () => {},
      });
    });
  }

  openReviewDialog(res: ReservationResponseDTO): void {
    const data: ReviewDialogData = {
      reservationId: res.id,
      offerTitle: res.offerTitle,
    };
    const ref = this.dialog.open(ReviewDialogComponent, {
      width: '480px',
      maxWidth: '95vw',
      data,
      panelClass: 'review-dialog-panel',
    });
    ref.afterClosed().subscribe(result => {
      if (result) {
        this.reviewedIds.add(res.id);
        this.cdr.detectChanges();
      }
    });
  }
}
