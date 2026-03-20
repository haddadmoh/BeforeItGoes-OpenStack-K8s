import { Component, OnInit, Inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule }  from '@angular/common';
import {
  ReactiveFormsModule, FormBuilder, FormGroup,
  Validators, AbstractControl, ValidationErrors
} from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule }       from '@angular/material/form-field';
import { MatInputModule }           from '@angular/material/input';
import { MatButtonModule }          from '@angular/material/button';
import { MatIconModule }            from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDatepickerModule }      from '@angular/material/datepicker';
import { MatNativeDateModule }      from '@angular/material/core';
import { MatSelectModule }          from '@angular/material/select';
import { ReservationService }       from '../services/reservation.service';
import { OfferResponseDTO }         from '../models/offer.model';

@Component({
  selector: 'app-reservation-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatSelectModule,
  ],
  templateUrl: './reservation-dialog.component.html',
  styleUrls:   ['./reservation-dialog.component.scss']
})
export class ReservationDialogComponent implements OnInit {

  reservationForm!: FormGroup;
  timeSlots: string[] = [];
  isLoading = false;

  // ✅ minDate et maxDate basés sur les dates de l'offre
  minDate: Date = new Date();
  maxDate: Date = new Date();

  constructor(
    private fb:                 FormBuilder,
    private reservationService: ReservationService,
    private snackBar:           MatSnackBar,
    private cdr:                ChangeDetectorRef,
    public  dialogRef:          MatDialogRef<ReservationDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public offer: OfferResponseDTO
  ) {}

  // ── Lifecycle ───────────────────────────────────────────

  ngOnInit(): void {
    this.generateTimeSlots();

    // ✅ minDate = début de l'offre, maxDate = fin de l'offre
    this.minDate = new Date(this.offer.pickupStartTime);
    this.maxDate = new Date(this.offer.pickupEndTime);

    this.reservationForm = this.fb.group({
      quantity:   [1, [
        Validators.required,
        Validators.min(1),
        Validators.max(this.offer.quantityAvailable)
      ]],
      pickupDate: [null, Validators.required],
      pickupTime: [null, Validators.required],
    }, { validators: () => this.pickupInRangeValidator() }); // ← validator groupe

    // Recalcul dynamique à chaque changement
    this.reservationForm.valueChanges.subscribe(() => this.cdr.detectChanges());
  }

  // ── Time slots 00:00 → 23:30 ────────────────────────────

  private generateTimeSlots(): void {
    for (let h = 0; h < 24; h++) {
      for (const m of [0, 30]) {
        this.timeSlots.push(
          `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}`
        );
      }
    }
  }

  // ── Validator — pickup dans le créneau de l'offre ───────

  private pickupInRangeValidator(): ValidationErrors | null {
    const form = this.reservationForm;
    if (!form) return null;

    const date = form.get('pickupDate')?.value;
    const time = form.get('pickupTime')?.value;

    if (!date || !time) return null;

    const [h, m] = (time as string).split(':').map(Number);
    const selected = new Date(date);
    selected.setHours(h, m, 0, 0);

    const start = new Date(this.offer.pickupStartTime);
    const end   = new Date(this.offer.pickupEndTime);

    if (selected < start || selected > end) {
      return { outOfRange: true };
    }
    return null;
  }

  // ── Getters ─────────────────────────────────────────────

  get quantityCtrl(): AbstractControl { return this.reservationForm.get('quantity')!; }

  get totalPrice(): number {
    const qty = +this.quantityCtrl.value || 0;
    return Math.round(qty * this.offer.discountedPrice * 100) / 100;
  }

  // ── Helpers affichage créneau ───────────────────────────

  formatSlot(dt: string): string {
    if (!dt) return '—';
    return new Date(dt).toLocaleString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
      timeZone: 'Africa/Tunis',
    });
  }

  // ── Timezone fix ────────────────────────────────────────

  private formatLocalDateTime(date: Date): string {
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}` +
           `T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
  }

  // ── Submit ──────────────────────────────────────────────

  onSubmit(): void {
    if (this.reservationForm.invalid) {
      this.reservationForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.cdr.detectChanges();

    const { quantity, pickupDate, pickupTime } = this.reservationForm.value;
    const [h, m] = (pickupTime as string).split(':').map(Number);
    const dt = new Date(pickupDate);
    dt.setHours(h, m, 0, 0);

    this.reservationService.createReservation({
      offerId:    this.offer.id,
      quantity:   +quantity,
      pickupTime: this.formatLocalDateTime(dt),
    }).subscribe({
      next: () => {
        this.isLoading = false;
        this.snackBar.open('✅ Reservation created successfully!', 'Close', {
          duration: 4000, panelClass: ['snack-success'],
          horizontalPosition: 'right', verticalPosition: 'top',
        });
        this.dialogRef.close(true);
      },
      error: err => {
        this.isLoading = false;
        const msg = err?.error?.message ?? '❌ Error creating reservation. Please try again.';
        this.snackBar.open(msg, 'Close', {
          duration: 5000, panelClass: ['snack-error'],
          horizontalPosition: 'right', verticalPosition: 'top',
        });
        this.cdr.detectChanges();
      }
    });
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }
}