import { Component, OnInit, Inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule }  from '@angular/common';
import {
  ReactiveFormsModule, FormBuilder, FormGroup,
  Validators, AbstractControl, ValidationErrors
} from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule }       from '@angular/material/form-field';
import { MatInputModule }           from '@angular/material/input';
import { MatSelectModule }          from '@angular/material/select';
import { MatButtonModule }          from '@angular/material/button';
import { MatIconModule }            from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDatepickerModule }      from '@angular/material/datepicker';
import { MatNativeDateModule }      from '@angular/material/core';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { OfferService }             from '../services/offer.service';
import { OfferResponseDTO, OFFER_CATEGORIES } from '../models/offer.model';

// ── Validator : prix réduit < prix original ──────────────
function discountValidator(group: AbstractControl): ValidationErrors | null {
  const orig = group.get('originalPrice')?.value;
  const disc = group.get('discountedPrice')?.value;
  return (orig && disc && +disc >= +orig) ? { discountInvalid: true } : null;
}

// ── Validator : dates pickup ─────────────────────────────
function pickupTimeValidator(group: AbstractControl): ValidationErrors | null {
  const sd = group.get('pickupStartDate')?.value;
  const st = group.get('pickupStartTime')?.value;
  const ed = group.get('pickupEndDate')?.value;
  const et = group.get('pickupEndTime')?.value;

  if (!sd || !st || !ed || !et) return null;

  try {
    const [sh, sm] = (st as string).split(':').map(Number);
    const [eh, em] = (et as string).split(':').map(Number);

    const start = new Date(sd instanceof Date ? sd.getTime() : sd);
    start.setHours(sh, sm, 0, 0);

    const end = new Date(ed instanceof Date ? ed.getTime() : ed);
    end.setHours(eh, em, 0, 0);

    const now = new Date();

    // ✅ 1. Start ne peut pas être dans le passé
    if (start < now) return { startInPast: true };

    // ✅ 2. End doit être strictement après start
    if (end <= start) return { timeInvalid: true };

  } catch (e) { return null; }

  return null;
}

// ── Component ────────────────────────────────────────────
@Component({
  selector: 'app-edit-offer-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatDatepickerModule,
    MatNativeDateModule,
  ],
  templateUrl: './edit-offer-dialog.component.html',
  styleUrls:  ['./edit-offer-dialog.component.scss']
})
export class EditOfferDialogComponent implements OnInit {

  editForm!: FormGroup;
  categories  = OFFER_CATEGORIES;
  timeSlots:  string[] = [];

  // ✅ minDate = min(today, offerStart) pour autoriser l'édition d'offres existantes
  minDate: Date = new Date();

  selectedFile: File | null   = null;
  imagePreview: string | null = null;
  isDragOver  = false;
  isLoading   = false;

  constructor(
    private fb:        FormBuilder,
    private offerSvc:  OfferService,
    private snackBar:  MatSnackBar,
    private cdr:       ChangeDetectorRef,
    public  dialogRef: MatDialogRef<EditOfferDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public offer: OfferResponseDTO
  ) {}

  // ── Lifecycle ───────────────────────────────────────────

  ngOnInit(): void {
    this.generateTimeSlots();
    this.imagePreview = this.offer.imageUrl ?? null;

    // ✅ minDate = min entre aujourd'hui et la date de l'offre
    // (évite que le datepicker soit invalide si l'offre a une date passée)
    const offerStart = this.offer.pickupStartTime
      ? new Date(this.offer.pickupStartTime) : new Date();
    this.minDate = offerStart < new Date() ? offerStart : new Date();

    this.buildForm();

    // Recalcul live du validator dates
    this.editForm.get('timeGroup')!.valueChanges.subscribe(() => {
      this.cdr.detectChanges();
    });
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

  // ── Build form pre-filled ───────────────────────────────

  private buildForm(): void {
    const start = this.offer.pickupStartTime ? new Date(this.offer.pickupStartTime) : null;
    const end   = this.offer.pickupEndTime   ? new Date(this.offer.pickupEndTime)   : null;

    // Pré-remplir avec l'heure locale exacte
    const startTimeStr = start
      ? `${start.getHours().toString().padStart(2,'0')}:${start.getMinutes().toString().padStart(2,'0')}`
      : null;
    const endTimeStr = end
      ? `${end.getHours().toString().padStart(2,'0')}:${end.getMinutes().toString().padStart(2,'0')}`
      : null;

    this.editForm = this.fb.group({
      title:       [this.offer.title,       [Validators.required, Validators.minLength(5)]],
      description: [this.offer.description, Validators.required],
      category:    [this.offer.category,    Validators.required],

      pricingGroup: this.fb.group({
        originalPrice:   [this.offer.originalPrice,   [Validators.required, Validators.min(0.01)]],
        discountedPrice: [this.offer.discountedPrice, [Validators.required, Validators.min(0.01)]],
      }, { validators: discountValidator }),

      quantityAvailable: [this.offer.quantityAvailable, [Validators.required, Validators.min(1)]],

      timeGroup: this.fb.group({
        pickupStartDate: [start, Validators.required],
        pickupStartTime: [startTimeStr, Validators.required],
        pickupEndDate:   [end,   Validators.required],
        pickupEndTime:   [endTimeStr,   Validators.required],
      }, { validators: pickupTimeValidator }),
    });
  }

  // ── Getters ─────────────────────────────────────────────

  get titleCtrl():       AbstractControl { return this.editForm.get('title')!; }
  get descriptionCtrl(): AbstractControl { return this.editForm.get('description')!; }
  get categoryCtrl():    AbstractControl { return this.editForm.get('category')!; }
  get pricingGroup():    FormGroup       { return this.editForm.get('pricingGroup') as FormGroup; }
  get originalCtrl():    AbstractControl { return this.pricingGroup.get('originalPrice')!; }
  get discountedCtrl():  AbstractControl { return this.pricingGroup.get('discountedPrice')!; }
  get quantityCtrl():    AbstractControl { return this.editForm.get('quantityAvailable')!; }
  get timeGroup():       FormGroup       { return this.editForm.get('timeGroup') as FormGroup; }

  get discountPercent(): number {
    const orig = +this.pricingGroup.get('originalPrice')?.value;
    const disc = +this.pricingGroup.get('discountedPrice')?.value;
    return (orig > 0 && disc > 0 && disc < orig)
      ? Math.round(((orig - disc) / orig) * 100) : 0;
  }

  // ── Timezone fix ────────────────────────────────────────

  private formatLocalDateTime(date: Date): string {
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
           `T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
  }

  // ── Image ───────────────────────────────────────────────

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.[0]) this.processFile(input.files[0]);
    input.value = '';
  }

  onDragOver(e: DragEvent): void { e.preventDefault(); this.isDragOver = true; }
  onDragLeave(): void            { this.isDragOver = false; }

  onDrop(e: DragEvent): void {
    e.preventDefault(); this.isDragOver = false;
    const f = e.dataTransfer?.files[0];
    if (f?.type.startsWith('image/')) this.processFile(f);
  }

  private processFile(file: File): void {
    this.selectedFile = file;
    const reader = new FileReader();
    reader.onload = e => {
      this.imagePreview = e.target?.result as string;
      this.cdr.detectChanges();
    };
    reader.readAsDataURL(file);
  }

  removeImage(): void {
    this.selectedFile = null;
    this.imagePreview = null;
    this.cdr.detectChanges();
  }

  // ── Submit ──────────────────────────────────────────────

  onSubmit(): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.cdr.detectChanges();

    const { title, description, category, quantityAvailable } = this.editForm.value;
    const { originalPrice, discountedPrice }                  = this.pricingGroup.value;
    const { pickupStartDate, pickupStartTime,
            pickupEndDate,   pickupEndTime }                   = this.timeGroup.value;

    const [sh, sm] = (pickupStartTime as string).split(':').map(Number);
    const [eh, em] = (pickupEndTime   as string).split(':').map(Number);

    const startDT = new Date(pickupStartDate instanceof Date ? pickupStartDate.getTime() : pickupStartDate);
    startDT.setHours(sh, sm, 0, 0);

    const endDT = new Date(pickupEndDate instanceof Date ? pickupEndDate.getTime() : pickupEndDate);
    endDT.setHours(eh, em, 0, 0);

    const payload = {
      title, description, category,
      originalPrice:     +originalPrice,
      discountedPrice:   +discountedPrice,
      quantityAvailable: +quantityAvailable,
      pickupStartTime:   this.formatLocalDateTime(startDT),
      pickupEndTime:     this.formatLocalDateTime(endDT),
    };

    this.offerSvc.updateOffer(this.offer.id, payload, this.selectedFile ?? undefined)
      .subscribe({
        next: updated => {
          this.isLoading = false;
          this.snackBar.open('✅ Offer updated successfully!', 'Close', {
            duration: 4000, panelClass: ['snack-success'],
            horizontalPosition: 'right', verticalPosition: 'bottom',
          });
          this.dialogRef.close(updated);
        },
        error: err => {
          this.isLoading = false;
          const msg = err?.error?.message ?? '❌ Error updating offer. Please try again.';
          this.snackBar.open(msg, 'Close', {
            duration: 5000, panelClass: ['snack-error'],
            horizontalPosition: 'right', verticalPosition: 'bottom',
          });
          console.error(err);
          this.cdr.detectChanges();
        }
      });
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}