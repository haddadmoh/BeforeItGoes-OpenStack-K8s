import {
  Component, OnInit, OnDestroy, AfterViewInit,
  ChangeDetectorRef, ElementRef, ViewChild,
} from '@angular/core';
import { CommonModule }        from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatIconModule }       from '@angular/material/icon';
import { MatButtonModule }     from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { loadStripe, Stripe, StripeCardElement } from '@stripe/stripe-js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

import { PaymentService }           from '../../services/payment.service';
import { ReservationService }       from '../../../offers/services/reservation.service';
import { ReservationTempService }   from '../../services/reservation-temp.service';
import { ReservationResponseDTO }   from '../../../offers/models/reservation.model';
import { PaymentResponseDTO }       from '../../models/payment.model';

const STRIPE_PUBLIC_KEY =
  'pk_test_51TGoz13kCkoEBqdvJclPtiK336OPREOL0K6eBQ7DYbKNPdvkUDKeqH37zU0erpM1qSgf7KVni22vk3i2DvORocjS00s3gXgTkn';

@Component({
  selector:    'app-payment',
  standalone:  true,
  imports: [
    CommonModule, RouterModule,
    MatIconModule, MatButtonModule,
    MatProgressSpinnerModule, MatSnackBarModule,
  ],
  templateUrl: './payment.component.html',
  styleUrls:   ['./payment.component.scss'],
})
export class PaymentComponent implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('cardElement') cardElementRef!: ElementRef;

  reservation:    ReservationResponseDTO | null = null;
  payment:        PaymentResponseDTO     | null = null;
  selectedMethod: 'CARD' | 'CASH'       | null = null;

  isLoadingPage  = false;
  isProcessing   = false;
  paymentSuccess = false;
  errorMessage   = '';

  mode: 'new' | 'existing' = 'new';
  reservationId?: number;

  private stripe:      Stripe           | null = null;
  private cardElement: StripeCardElement | null = null;
  private clientSecret = '';

  constructor(
    private route:                  ActivatedRoute,
    private router:                 Router,
    private paymentService:         PaymentService,
    private reservationService:     ReservationService,
    private reservationTempService: ReservationTempService,
    private snackBar:               MatSnackBar,
    private cdr:                    ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.mode          = 'existing';
      this.reservationId = +idParam;
      this.loadExistingReservation();
    } else {
      this.mode = 'new';
      if (!this.reservationTempService.hasData()) {
        this.router.navigate(['/offers']);
      }
    }
  }

  ngAfterViewInit(): void {}
  ngOnDestroy(): void { this.cardElement?.destroy(); }

  // ── Getters ───────────────────────────────────────────

  get pendingData() { return this.reservationTempService.get(); }

  get displayTitle(): string {
    return this.reservation?.offerTitle ?? this.pendingData?.offerTitle ?? '';
  }

  get displayTotal(): number {
    return this.reservation?.totalPrice ?? this.pendingData?.totalPrice ?? 0;
  }

  get displayQuantity(): number {
    return this.reservation?.quantity ?? this.pendingData?.quantity ?? 0;
  }

  get displayClientName(): string {
    return this.reservation?.userName ?? '—';
  }

  get displayPaymentMethod(): string {
    return this.payment?.paymentMethod ??
           this.selectedMethod ??
           (this.reservation as any)?.paymentMethod ?? '—';
  }

  get displayPaymentDate(): string | null {
    return this.payment?.paymentDate ??
           this.payment?.createdAt ??
           this.reservation?.updatedAt ??
           this.reservation?.reservationDate ?? null;
  }

  get displayVendorName(): string {
    return (this.reservation as any)?.vendorName ?? 'BeforeItGoes Vendor';
  }

  get displayPaymentStatus(): string {
    return this.payment?.paymentStatus ??
           (this.reservation as any)?.paymentStatus ?? 'PAID';
  }

  get canDownloadReceipt(): boolean {
    return !!this.reservation && (!!this.payment || this.paymentSuccess);
  }

  get isCardSuccess(): boolean {
    return this.paymentSuccess && this.displayPaymentMethod === 'CARD';
  }

  get statusColor(): string {
    switch (this.payment?.paymentStatus) {
      case 'PAID':   return '#80b500';
      case 'FAILED': return '#e53935';
      default:       return '#ff9800';
    }
  }

  // ── Load ──────────────────────────────────────────────

  private handleCashSuccess(message: string): void {
    this.isProcessing = false;
    this.paymentSuccess = false;
    this.reservationTempService.clear();
    this.snackBar.open(message, 'Close', {
      duration: 5000, panelClass: ['snack-success'],
      horizontalPosition: 'right', verticalPosition: 'top',
    });
    this.router.navigate(['/reservations']);
    this.cdr.detectChanges();
  }

  private loadExistingReservation(): void {
    this.isLoadingPage = true;
    this.reservationService.getReservationById(this.reservationId!).subscribe({
      next: res => { this.reservation = res; this.loadPayment(); },
      error: () => {
        this.isLoadingPage = false;
        this.errorMessage  = 'Reservation not found.';
        this.cdr.detectChanges();
      }
    });
  }

  private loadPayment(): void {
    this.paymentService.getPaymentByReservation(this.reservationId!).subscribe({
      next: p => {
        this.payment       = p;
        this.isLoadingPage = false;
        if (p.paymentStatus === 'PAID') this.paymentSuccess = true;
        this.cdr.detectChanges();
      },
      error: () => { this.isLoadingPage = false; this.cdr.detectChanges(); }
    });
  }

  // ── Stripe ────────────────────────────────────────────

  selectMethod(method: 'CARD' | 'CASH'): void {
    this.selectedMethod = method;
    this.errorMessage   = '';
    this.cardElement?.destroy();
    this.cardElement = null;
    if (method === 'CARD') setTimeout(() => this.initStripe(), 100);
    this.cdr.detectChanges();
  }

  private async initStripe(): Promise<void> {
    if (!this.stripe) this.stripe = await loadStripe(STRIPE_PUBLIC_KEY);
    if (!this.stripe || !this.cardElementRef) return;

    const elements = this.stripe.elements();
    this.cardElement = elements.create('card', {
      style: {
        base: {
          color: '#1a1a2e', fontFamily: 'system-ui, sans-serif',
          fontSize: '16px', fontSmoothing: 'antialiased',
          '::placeholder': { color: '#8888aa' },
        },
        invalid: { color: '#e53935', iconColor: '#e53935' },
      },
      hidePostalCode: true,
    });
    this.cardElement.mount(this.cardElementRef.nativeElement);
  }

// ── ✅ CARD (FIXED) ───────────────────────────────────────────

async payWithCard(): Promise<void> {
  if (!this.stripe || !this.cardElement) return;

  this.isProcessing = true;
  this.errorMessage = '';
  this.cdr.detectChanges();

  try {
    // 🔥 STEP 1 — CREATE RESERVATION (FIX PRINCIPAL)
    if (this.mode === 'new') {
      const dto = this.reservationTempService.toReservationRequest();
      if (!dto) throw new Error('No reservation data found.');

      const reservation = await new Promise<any>((resolve, reject) => {
        this.reservationService
          .createReservation({ ...dto, paymentMethod: 'CARD' })
          .subscribe({
            next: resolve,
            error: reject
          });
      });

      this.reservationId = reservation.id;
      this.reservation   = reservation;
    }

    // 🔥 STEP 2 — CREATE PAYMENT INTENT
    const intent = await new Promise<any>((resolve, reject) => {
      this.paymentService
        .createPaymentIntent(this.reservationId!)
        .subscribe({
          next: resolve,
          error: reject
        });
    });

    if (!intent) throw new Error('Failed to create payment intent.');
    this.clientSecret = intent.clientSecret;

    // 🔥 STEP 3 — STRIPE PAYMENT
    const result = await this.stripe.confirmCardPayment(this.clientSecret, {
      payment_method: { card: this.cardElement },
    });

    if (result.error) {
      this.errorMessage = result.error.message || 'Payment failed.';
      return;
    }

    // 🔥 STEP 4 — CONFIRM BACKEND
    if (result.paymentIntent?.status === 'succeeded') {

      const confirmedPayment = await new Promise<any>((resolve, reject) => {
        this.paymentService
          .confirmCardPaymentManually(this.reservationId!)
          .subscribe({
            next: resolve,
            error: reject
          });
      });

      this.payment = confirmedPayment;
      this.paymentSuccess = true;
      this.reservationTempService.clear();

      // ✅ PDF + EMAIL (inchangé)
      await this.generateAndSendReceiptEmail();

      this.snackBar.open(
        '✅ Payment successful! Receipt sent to your email.',
        'Close',
        {
          duration: 6000,
          panelClass: ['snack-success'],
          horizontalPosition: 'right',
          verticalPosition: 'top',
        }
      );
    }

  } catch (err: any) {
    this.errorMessage = err?.message || 'An error occurred.';
  } finally {
    this.isProcessing = false;
    this.cdr.detectChanges();
  }
}

  // ── ✅ Générer PDF + envoyer email ─────────────────────

  private async generateAndSendReceiptEmail(): Promise<void> {
    try {
      const pdfBlob = this.generatePdfBlob();

      this.paymentService
        .sendReceiptEmail(this.reservationId!, pdfBlob)
        .subscribe({
          next: () => log('📧 Receipt email sent successfully'),
          error: err => console.warn('⚠️ Email send failed (non-blocking):', err?.message),
        });

    } catch (err) {
      // Ne pas bloquer le flux principal si l'email échoue
      console.warn('⚠️ Failed to generate/send receipt email:', err);
    }
  }

  // ── ✅ Télécharger le reçu manuellement ───────────────

  downloadReceipt(): void {
    if (!this.canDownloadReceipt || !this.reservation) {
      this.snackBar.open('Receipt is not available yet.', 'Close', {
        duration: 3500, panelClass: ['snack-error'],
        horizontalPosition: 'right', verticalPosition: 'top',
      });
      return;
    }

    const doc = this.buildPdfDoc();
    const filename = `beforeitgoes-receipt-${Date.now()}.pdf`;
    doc.save(filename);
  }

  // ── ✅ Construire le PDF (réutilisable) ───────────────

  private generatePdfBlob(): Blob {
    const doc = this.buildPdfDoc();
    return doc.output('blob');
  }

  private buildPdfDoc(): jsPDF {
    const reservationId  = this.reservationId ?? this.reservation?.id ?? 0;
    const paymentDateRaw = this.displayPaymentDate ?? new Date().toISOString();
    const pickupDateRaw  = this.reservation?.pickupTime ?? null;
    const generatedAt    = new Date();

    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();

    // ── Header ──────────────────────────────────────────
    doc.setFillColor(26, 26, 46);
    doc.rect(0, 0, pageWidth, 100, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('BeforeItGoes', 40, 44);

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text('Payment Receipt', 40, 66);

    doc.setFont('helvetica', 'bold');
    doc.text('Official Receipt', pageWidth - 40, 44, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.text(`Generated: ${this.formatDateTime(generatedAt.toISOString())}`,
      pageWidth - 40, 66, { align: 'right' });

    // ── Section title ────────────────────────────────────
    doc.setTextColor(26, 26, 46);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Receipt Summary', 40, 130);

    // ── Table ─────────────────────────────────────────────
    autoTable(doc, {
      startY: 146,
      theme: 'grid',
      tableWidth: pageWidth - 80,
      margin: { left: 40, right: 40 },
      head: [['Field', 'Value']],
      body: [
        ['Reservation ID',   `#RES-${String(reservationId).padStart(5, '0')}`],
        ['Offer Title',      this.displayTitle || '—'],
        ['Vendor',           this.displayVendorName],
        ['Client',           this.displayClientName],
        ['Quantity',         String(this.displayQuantity)],
        ['Total Amount',     `EUR ${this.displayTotal.toFixed(2)}`],
        ['Payment Method',   this.displayPaymentMethod],
        ['Payment Status',   this.displayPaymentStatus],
        ['Payment Date',     this.formatDateTime(paymentDateRaw)],
        ['Pickup Time',      pickupDateRaw ? this.formatDateTime(pickupDateRaw) : '—'],
      ],
      headStyles: {
        fillColor: [128, 181, 0],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      styles: { fontSize: 10, cellPadding: 8, lineColor: [232, 232, 240], lineWidth: 1 },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 170 } },
      alternateRowStyles: { fillColor: [248, 250, 255] },
    });

    const finalY =
      (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 420;

    // ── Footer ────────────────────────────────────────────
    doc.setDrawColor(232, 232, 240);
    doc.line(40, finalY + 24, pageWidth - 40, finalY + 24);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(90, 90, 110);
    doc.text('Thank you for using BeforeItGoes. 🌱', 40, finalY + 46);
    doc.text('This receipt confirms your payment details.', 40, finalY + 62);

    return doc;
  }

  // ── CASH ──────────────────────────────────────────────

  payWithCash(): void {
    this.isProcessing = true;
    this.errorMessage = '';
    this.cdr.detectChanges();

    if (this.mode === 'new') {
      const dto = this.reservationTempService.toReservationRequest();
      if (!dto) {
        this.errorMessage = 'No reservation data found.';
        this.isProcessing = false;
        this.cdr.detectChanges();
        return;
      }

      this.reservationService.createReservation({ ...dto, paymentMethod: 'CASH' }).subscribe({
        next: reservation => {
          this.reservation   = reservation;
          this.reservationId = reservation.id;
          this.paymentService.createCashPayment(reservation.id).subscribe({
            next: p => { this.payment = p; this.handleCashSuccess('💵 Reservation created! Pay at pickup.'); },
            error: err => {
              this.isProcessing = false;
              this.errorMessage = err?.error?.message || 'Failed to register cash payment.';
              this.cdr.detectChanges();
            }
          });
        },
        error: err => {
          this.isProcessing = false;
          this.errorMessage = err?.error?.message || 'Failed to create reservation.';
          this.cdr.detectChanges();
        }
      });
    } else {
      this.paymentService.createCashPayment(this.reservationId!).subscribe({
        next: p => { this.payment = p; this.handleCashSuccess('💵 Cash payment registered. Pay at pickup!'); },
        error: err => {
          this.isProcessing = false;
          this.errorMessage = err?.error?.message || 'Failed to register cash payment.';
          this.cdr.detectChanges();
        }
      });
    }
  }

  goToMyReservations(): void { this.router.navigate(['/reservations']); }
  goBack(): void { this.router.navigate(['/offers']); }

  // ── Helpers ───────────────────────────────────────────

  private formatDateTime(dateInput: string): string {
    const date = new Date(dateInput);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: false,
    }).format(date);
  }
}

function log(msg: string): void { console.log(msg); }