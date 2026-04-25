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
import { MatDatepickerModule }      from '@angular/material/datepicker';
import { MatNativeDateModule }      from '@angular/material/core';
import { MatSelectModule }          from '@angular/material/select';
import { ReservationService }       from '../../offers/services/reservation.service';
import { ReservationResponseDTO }   from '../../offers/models/reservation.model';

@Component({
  selector: 'app-edit-reservation-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatButtonModule,
    MatIconModule, MatProgressSpinnerModule,
    MatDatepickerModule, MatNativeDateModule, MatSelectModule,
  ],
  templateUrl: './edit-reservation-dialog.component.html',
  styleUrls:   ['./edit-reservation-dialog.component.scss']
})
export class EditReservationDialogComponent implements OnInit {

  editForm!: FormGroup;
  timeSlots: string[] = [];
  isLoading = false;

  // ✅ Limites du datepicker = créneau de l'offre
  minDate!: Date;
  maxDate!: Date;

  constructor(
    private fb:                 FormBuilder,
    private reservationService: ReservationService,
    private cdr:                ChangeDetectorRef,
    public  dialogRef:          MatDialogRef<EditReservationDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public reservation: ReservationResponseDTO
  ) {}

  // ── Lifecycle ───────────────────────────────────────────

  ngOnInit(): void {
    this.generateTimeSlots();

    // ✅ Bornes du datepicker = créneau pickup de l'offre
    this.minDate = new Date(this.reservation.offerPickupStartTime);
    this.maxDate = new Date(this.reservation.offerPickupEndTime);

    // Pré-remplir avec les valeurs actuelles
    const current = this.reservation.pickupTime
      ? new Date(this.reservation.pickupTime) : null;

    const currentTimeStr = current
      ? `${current.getHours().toString().padStart(2,'0')}:${current.getMinutes().toString().padStart(2,'0')}`
      : null;

    this.editForm = this.fb.group({
      quantity:   [this.reservation.quantity,
                   [Validators.required, Validators.min(1)]],
      pickupDate: [current, Validators.required],
      pickupTime: [currentTimeStr, Validators.required],
    }, { validators: () => this.pickupInRangeValidator() }); // ✅ validator groupe

    // Recalcul dynamique
    this.editForm.valueChanges.subscribe(() => this.cdr.detectChanges());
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

  // ── ✅ Validator — pickup dans le créneau de l'offre ────

  private pickupInRangeValidator(): ValidationErrors | null {
    const form = this.editForm;
    if (!form) return null;

    const date = form.get('pickupDate')?.value;
    const time = form.get('pickupTime')?.value;

    if (!date || !time) return null;

    const [h, m] = (time as string).split(':').map(Number);
    const selected = new Date(date);
    selected.setHours(h, m, 0, 0);

    const start = new Date(this.reservation.offerPickupStartTime);
    const end   = new Date(this.reservation.offerPickupEndTime);

    if (selected < start || selected > end) {
      return { outOfRange: true };
    }
    return null;
  }

  // ── Getters ─────────────────────────────────────────────

  get quantityCtrl(): AbstractControl { return this.editForm.get('quantity')!; }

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
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.cdr.detectChanges();

    const { quantity, pickupDate, pickupTime } = this.editForm.value;
    const [h, m] = (pickupTime as string).split(':').map(Number);
    const dt = new Date(pickupDate);
    dt.setHours(h, m, 0, 0);

    this.reservationService.updateReservation(this.reservation.id, {
      quantity:   +quantity,
      pickupTime: this.formatLocalDateTime(dt),
    }).subscribe({
      next: updated => {
        this.isLoading = false;
        this.dialogRef.close(updated);
      },
      error: err => {
        this.isLoading = false;
        this.cdr.detectChanges();
        this.dialogRef.close({ error: err?.error?.message ?? 'Update failed' });
      }
    });
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}