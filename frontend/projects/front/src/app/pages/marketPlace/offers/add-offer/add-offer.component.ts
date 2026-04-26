import { Component, OnInit, ChangeDetectorRef, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Router } from '@angular/router';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { OfferService } from '../services/offer.service';
import { OFFER_CATEGORIES, OfferRequestDTO } from '../models/offer.model';

// ── Validator : prix réduit < prix original ──────────────
function discountValidator(group: AbstractControl): ValidationErrors | null {
  const orig = group.get('originalPrice')?.value;
  const disc = group.get('discountedPrice')?.value;
  return orig && disc && +disc >= +orig ? { discountInvalid: true } : null;
}

// ── Validator : dates pickup ─────────────────────────────
function pickupTimeValidator(group: AbstractControl): ValidationErrors | null {
  const sd = group.get('pickupStartDate')?.value;
  const st = group.get('pickupStartTime')?.value;
  const ed = group.get('pickupEndDate')?.value;
  const et = group.get('pickupEndTime')?.value;

  if (!sd || !st || !ed || !et) return null;

  const [sh, sm] = (st as string).split(':').map(Number);
  const [eh, em] = (et as string).split(':').map(Number);

  const start = new Date(sd);
  start.setHours(sh, sm, 0, 0);
  const end = new Date(ed);
  end.setHours(eh, em, 0, 0);
  const now = new Date();

  // ✅ 1. Start ne peut pas être dans le passé
  if (start < now) return { startInPast: true };

  // ✅ 2. End doit être strictement après start
  if (end <= start) return { timeInvalid: true };

  return null;
}

// ── Component ────────────────────────────────────────────
@Component({
  selector: 'app-add-offer',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    MatCardModule,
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
  templateUrl: './add-offer.component.html',
  styleUrls: ['./add-offer.component.scss'],
})
export class AddOfferComponent implements OnInit {
  offerForm!: FormGroup;
  categories = OFFER_CATEGORIES;
  timeSlots: string[] = [];

  selectedFile: File | null = null;
  imagePreview: string | null = null;
  isDragOver = false;
  isLoading = false;
  discountPercent = 0;
  minDate: Date = new Date(); // ← datepicker bloqué avant aujourd'hui

  constructor(
    private fb: FormBuilder,
    private offerService: OfferService,
    @Inject(MatSnackBar) private snackBar: MatSnackBar,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  // ── Lifecycle ───────────────────────────────────────────

  ngOnInit(): void {
    this.generateTimeSlots();

    this.offerForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5)]],
      description: ['', Validators.required],
      category: ['', Validators.required],

      pricingGroup: this.fb.group(
        {
          originalPrice: [null, [Validators.required, Validators.min(0.01)]],
          discountedPrice: [null, [Validators.required, Validators.min(0.01)]],
        },
        { validators: discountValidator },
      ),

      quantityAvailable: [null, [Validators.required, Validators.min(1)]],

      timeGroup: this.fb.group(
        {
          pickupStartDate: [null, Validators.required],
          pickupStartTime: [null, Validators.required],
          pickupEndDate: [null, Validators.required],
          pickupEndTime: [null, Validators.required],
        },
        { validators: pickupTimeValidator },
      ),
    });

    // Recalcul remise
    this.offerForm.get('pricingGroup')!.valueChanges.subscribe((v) => {
      const orig = +v.originalPrice,
        disc = +v.discountedPrice;
      this.discountPercent =
        orig > 0 && disc > 0 && disc < orig ? Math.round(((orig - disc) / orig) * 100) : 0;
    });

    // Recalcul live du validator dates
    this.offerForm.get('timeGroup')!.valueChanges.subscribe(() => {
      this.cdr.detectChanges();
    });
  }

  // ── Time slots 00:00 → 23:30 ────────────────────────────

  private generateTimeSlots(): void {
    for (let h = 0; h < 24; h++) {
      for (const m of [0, 30]) {
        this.timeSlots.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
      }
    }
  }

  // ── Getters ─────────────────────────────────────────────

  get titleCtrl(): AbstractControl {
    return this.offerForm.get('title')!;
  }
  get descriptionCtrl(): AbstractControl {
    return this.offerForm.get('description')!;
  }
  get categoryCtrl(): AbstractControl {
    return this.offerForm.get('category')!;
  }
  get pricingGroup(): FormGroup {
    return this.offerForm.get('pricingGroup') as FormGroup;
  }
  get originalCtrl(): AbstractControl {
    return this.pricingGroup.get('originalPrice')!;
  }
  get discountedCtrl(): AbstractControl {
    return this.pricingGroup.get('discountedPrice')!;
  }
  get quantityCtrl(): AbstractControl {
    return this.offerForm.get('quantityAvailable')!;
  }
  get timeGroup(): FormGroup {
    return this.offerForm.get('timeGroup') as FormGroup;
  }

  // ── Steps dynamiques ────────────────────────────────────

  get activeStep(): number {
    const detailsOk = this.titleCtrl.valid && this.descriptionCtrl.valid && this.categoryCtrl.valid;
    const pricingOk = this.pricingGroup.valid;
    const availOk = this.quantityCtrl.valid && this.timeGroup.valid;
    const imageOk = this.selectedFile !== null;

    if (detailsOk && pricingOk && availOk && imageOk) return 5;
    if (detailsOk && pricingOk && availOk) return 4;
    if (detailsOk && pricingOk) return 3;
    if (detailsOk) return 2;
    return 1;
  }

  // ── Timezone fix ────────────────────────────────────────

  private formatLocalDateTime(date: Date): string {
    const pad = (n: number) => n.toString().padStart(2, '0');
    return (
      `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
      `T${pad(date.getHours())}:${pad(date.getMinutes())}:00`
    );
  }

  // ── Image ───────────────────────────────────────────────

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.[0]) this.processFile(input.files[0]);
  }

  onDragOver(e: DragEvent): void {
    e.preventDefault();
    this.isDragOver = true;
  }
  onDragLeave(): void {
    this.isDragOver = false;
  }

  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.isDragOver = false;
    const f = e.dataTransfer?.files[0];
    if (f?.type.startsWith('image/')) this.processFile(f);
  }

  private processFile(file: File): void {
    this.selectedFile = file;
    const reader = new FileReader();
    reader.onload = (e) => (this.imagePreview = e.target?.result as string);
    reader.readAsDataURL(file);
  }

  removeImage(): void {
    this.selectedFile = null;
    this.imagePreview = null;
  }

  // ── Reset ────────────────────────────────────────────────

  resetFormClean(): void {
    this.offerForm.reset();
    Object.keys(this.offerForm.controls).forEach((key) => {
      const ctrl = this.offerForm.get(key);
      ctrl?.setErrors(null);
      ctrl?.markAsUntouched();
      ctrl?.markAsPristine();
      if (ctrl instanceof FormGroup) {
        Object.keys(ctrl.controls).forEach((sub) => {
          ctrl.get(sub)?.setErrors(null);
          ctrl.get(sub)?.markAsUntouched();
          ctrl.get(sub)?.markAsPristine();
        });
      }
    });
    this.removeImage();
    this.discountPercent = 0;
  }

  // ── Submit ──────────────────────────────────────────────

  onSubmit(): void {
    if (this.offerForm.invalid) {
      this.offerForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.cdr.detectChanges();

    const { title, description, category, quantityAvailable } = this.offerForm.value;
    const { originalPrice, discountedPrice } = this.pricingGroup.value;
    const { pickupStartDate, pickupStartTime, pickupEndDate, pickupEndTime } = this.timeGroup.value;

    const [sh, sm] = (pickupStartTime as string).split(':').map(Number);
    const [eh, em] = (pickupEndTime as string).split(':').map(Number);

    const startDT = new Date(pickupStartDate);
    startDT.setHours(sh, sm, 0, 0);
    const endDT = new Date(pickupEndDate);
    endDT.setHours(eh, em, 0, 0);

    const payload: OfferRequestDTO = {
      title,
      description,
      category,
      originalPrice: +originalPrice,
      discountedPrice: +discountedPrice,
      quantityAvailable: +quantityAvailable,
      pickupStartTime: this.formatLocalDateTime(startDT),
      pickupEndTime: this.formatLocalDateTime(endDT),
    };

    this.offerService.createOffer(payload, this.selectedFile ?? undefined).subscribe({
      next: () => {
        this.isLoading = false;
        this.snackBar.open('✅ Offer published successfully!', 'Close', {
          duration: 4000,
          panelClass: ['snack-success'],
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
        this.resetFormClean();
        void this.router.navigate(['/offers']);
      },
      error: (err) => {
        this.isLoading = false;
        const msg = err?.error?.message ?? '❌ Error publishing offer. Please try again.';
        this.snackBar.open(msg, 'Close', {
          duration: 5000,
          panelClass: ['snack-error'],
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
        console.error(err);
      },
    });
  }
}
