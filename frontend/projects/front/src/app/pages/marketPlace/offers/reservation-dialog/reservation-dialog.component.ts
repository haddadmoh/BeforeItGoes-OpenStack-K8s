import { Component, OnInit, Inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule }  from '@angular/common';
import {
  ReactiveFormsModule, FormBuilder, FormGroup,
  Validators, AbstractControl, ValidationErrors
} from '@angular/forms';
import { Router }                   from '@angular/router';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule }       from '@angular/material/form-field';
import { MatInputModule }           from '@angular/material/input';
import { MatButtonModule }          from '@angular/material/button';
import { MatIconModule }            from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDatepickerModule }      from '@angular/material/datepicker';
import { MatNativeDateModule }      from '@angular/material/core';
import { MatSelectModule }          from '@angular/material/select';
import { OfferResponseDTO }         from '../models/offer.model';
import { ReservationTempService }   from '../../payments/services/reservation-temp.service';
import { LocationPickerDialogComponent, LocationResult } from '../location-picker-dialog/location-picker-dialog.component';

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

  minDate: Date = new Date();
  maxDate: Date = new Date();

  constructor(
    private fb:                     FormBuilder,
    private snackBar:               MatSnackBar,
    private cdr:                    ChangeDetectorRef,
    private router:                 Router,
    private dialog:                 MatDialog,
    private reservationTempService: ReservationTempService,
    public  dialogRef:              MatDialogRef<ReservationDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public offer: OfferResponseDTO
  ) {}

  ngOnInit(): void {
    this.generateTimeSlots();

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
    }, { validators: () => this.pickupInRangeValidator() });

    this.reservationForm.valueChanges.subscribe(() => this.cdr.detectChanges());
  }

  private generateTimeSlots(): void {
    for (let h = 0; h < 24; h++) {
      for (const m of [0, 30]) {
        this.timeSlots.push(
          `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}`
        );
      }
    }
  }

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

  get quantityCtrl(): AbstractControl { return this.reservationForm.get('quantity')!; }

  get totalPrice(): number {
    const qty = +this.quantityCtrl.value || 0;
    return Math.round(qty * this.offer.discountedPrice * 100) / 100;
  }

  formatSlot(dt: string): string {
    if (!dt) return '—';
    return new Date(dt).toLocaleString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
      timeZone: 'Africa/Tunis',
    });
  }

  private formatLocalDateTime(date: Date): string {
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}` +
           `T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
  }

  // ── Submit — stocke les données, ouvre le sélecteur de localisation, puis redirige ─

  onSubmit(): void {
    if (this.reservationForm.invalid) {
      this.reservationForm.markAllAsTouched();
      return;
    }

    const { quantity, pickupDate, pickupTime } = this.reservationForm.value;
    const [h, m] = (pickupTime as string).split(':').map(Number);
    const dt = new Date(pickupDate);
    dt.setHours(h, m, 0, 0);

    // 1. Stocker les données temporaires sans la localisation
    this.reservationTempService.set({
      offerId:    this.offer.id,
      quantity:   +quantity,
      pickupTime: this.formatLocalDateTime(dt),
      offerTitle: this.offer.title,
      totalPrice: this.totalPrice,
      imageUrl:   this.offer.imageUrl,
    });

    // 2. Fermer ce dialog et ouvrir le sélecteur de localisation
    this.dialogRef.close(true);

    const locationRef = this.dialog.open(LocationPickerDialogComponent, {
      width:      '680px',
      maxWidth:   '95vw',
      panelClass: 'location-picker-panel',
      disableClose: true,
    });

    locationRef.afterClosed().subscribe((result: LocationResult | null) => {
      if (result) {
        // 3. Merge delivery coordinates into the existing temp data.
        // Guard against a null read — if sessionStorage was somehow cleared
        // between set() and here, re-write the full data with coordinates.
        const current = this.reservationTempService.get();
        if (current) {
          this.reservationTempService.set({ ...current, destLat: result.lat, destLng: result.lng });
        }
        // If current is null here, the base data was lost — navigate anyway
        // and PaymentComponent will redirect to /offers with a clear message.
      }
      // 4. Navigate to payment (with or without delivery coordinates)
      this.router.navigate(['/payment']);
    });
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }
}