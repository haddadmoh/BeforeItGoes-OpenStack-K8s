import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule, FormBuilder, FormGroup,
  Validators, AbstractControl, ValidationErrors
} from '@angular/forms';
import { MatCardModule }            from '@angular/material/card';
import { MatFormFieldModule }       from '@angular/material/form-field';
import { MatInputModule }           from '@angular/material/input';
import { MatSelectModule }          from '@angular/material/select';
import { MatButtonModule }          from '@angular/material/button';
import { MatIconModule }            from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDatepickerModule }      from '@angular/material/datepicker';
import { MatNativeDateModule }      from '@angular/material/core';
import { OfferService }             from '../services/offer.service';
import { OFFER_CATEGORIES, OfferRequestDTO } from '../models/offer.model';

// ── Validators ───────────────────────────────────────────

function discountValidator(group: AbstractControl): ValidationErrors | null {
  const orig = group.get('originalPrice')?.value;
  const disc = group.get('discountedPrice')?.value;
  return (orig && disc && +disc >= +orig) ? { discountInvalid: true } : null;
}

function pickupTimeValidator(group: AbstractControl): ValidationErrors | null {
  const sd = group.get('pickupStartDate')?.value;
  const st = group.get('pickupStartTime')?.value; // "HH:mm"
  const ed = group.get('pickupEndDate')?.value;
  const et = group.get('pickupEndTime')?.value;   // "HH:mm"

  if (sd && st && ed && et) {
    const [sh, sm] = (st as string).split(':').map(Number);
    const [eh, em] = (et as string).split(':').map(Number);

    const start = new Date(sd);
    start.setHours(sh, sm, 0);

    const end = new Date(ed);
    end.setHours(eh, em, 0);

    if (end <= start) return { timeInvalid: true };
  }
  return null;
}

// ── Component ────────────────────────────────────────────

@Component({
  selector: 'app-add-offer',
  standalone: true,
  imports: [
    CommonModule,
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
  styleUrls: ['./add-offer.component.scss']
})
export class AddOfferComponent implements OnInit {

  offerForm!: FormGroup;
  categories = OFFER_CATEGORIES;
  timeSlots: string[] = [];

  selectedFile: File | null   = null;
  imagePreview: string | null = null;
  isDragOver    = false;
  isLoading     = false;
  discountPercent = 0;
  minDate: Date = new Date();

  // En production → récupérer depuis AuthService
  private vendorId = 1;

  constructor(
    private fb:           FormBuilder,
    private offerService: OfferService,
    private snackBar:     MatSnackBar,
    private cdr:          ChangeDetectorRef
  ) {}

  // ── Lifecycle ───────────────────────────────────────────

  ngOnInit(): void {
    this.generateTimeSlots();

    this.offerForm = this.fb.group({
      title:       ['', [Validators.required, Validators.minLength(5)]],
      description: ['', Validators.required],
      category:    ['', Validators.required],

      pricingGroup: this.fb.group({
        originalPrice:   [null, [Validators.required, Validators.min(0.01)]],
        discountedPrice: [null, [Validators.required, Validators.min(0.01)]],
      }, { validators: discountValidator }),

      quantityAvailable: [null, [Validators.required, Validators.min(1)]],

      timeGroup: this.fb.group({
        pickupStartDate: [null, Validators.required],
        pickupStartTime: [null, Validators.required],
        pickupEndDate:   [null, Validators.required],
        pickupEndTime:   [null, Validators.required],
      }, { validators: pickupTimeValidator }),
    });

    // Recalcul automatique du % de remise
    this.offerForm.get('pricingGroup')!.valueChanges.subscribe(v => {
      const orig = +v.originalPrice, disc = +v.discountedPrice;
      this.discountPercent = (orig > 0 && disc > 0 && disc < orig)
        ? Math.round(((orig - disc) / orig) * 100) : 0;
    });
  }

  // ── Génération créneaux 00:00 → 23:30 ──────────────────

  private generateTimeSlots(): void {
    for (let h = 0; h < 24; h++) {
      for (const m of [0, 30]) {
        const hh = h.toString().padStart(2, '0');
        const mm = m.toString().padStart(2, '0');
        this.timeSlots.push(`${hh}:${mm}`);
      }
    }
  }

  // ── Getters form controls ───────────────────────────────

  get titleCtrl()       { return this.offerForm.get('title'); }
  get descriptionCtrl() { return this.offerForm.get('description'); }
  get categoryCtrl()    { return this.offerForm.get('category'); }
  get pricingGroup()    { return this.offerForm.get('pricingGroup') as FormGroup; }
  get originalCtrl()    { return this.pricingGroup.get('originalPrice'); }
  get discountedCtrl()  { return this.pricingGroup.get('discountedPrice'); }
  get quantityCtrl()    { return this.offerForm.get('quantityAvailable'); }
  get timeGroup()       { return this.offerForm.get('timeGroup') as FormGroup; }

  // ── Steps dynamiques ────────────────────────────────────

  get activeStep(): number {
    const detailsOk = this.titleCtrl?.valid
                   && this.descriptionCtrl?.valid
                   && this.categoryCtrl?.valid;
    const pricingOk = this.pricingGroup?.valid;
    const availOk   = this.quantityCtrl?.valid && this.timeGroup?.valid;
    const imageOk   = this.selectedFile !== null;

    if (imageOk)    return 5;
    if (availOk)    return 4;
    if (pricingOk)  return 3;
    if (detailsOk)  return 2;
    return 1;
  }

  // ── Image ───────────────────────────────────────────────

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.[0]) this.processFile(input.files[0]);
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
    reader.onload = e => (this.imagePreview = e.target?.result as string);
    reader.readAsDataURL(file);
  }

  removeImage(): void {
    this.selectedFile = null;
    this.imagePreview = null;
  }

  // ── Reset propre du formulaire ──────────────────────────

  private resetFormClean(): void {
    this.offerForm.reset();

    // Parcourir tous les controls et sous-groupes
    Object.keys(this.offerForm.controls).forEach(key => {
      const control = this.offerForm.get(key);
      control?.setErrors(null);
      control?.markAsUntouched();
      control?.markAsPristine();

      // Reset les sous-groupes (pricingGroup, timeGroup)
      if (control instanceof FormGroup) {
        Object.keys(control.controls).forEach(subKey => {
          const subControl = control.get(subKey);
          subControl?.setErrors(null);
          subControl?.markAsUntouched();
          subControl?.markAsPristine();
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
    const { originalPrice, discountedPrice }                  = this.pricingGroup.value;
    const { pickupStartDate, pickupStartTime,
            pickupEndDate,   pickupEndTime }                   = this.timeGroup.value;

    // pickupStartTime / pickupEndTime sont des strings "HH:mm"
    const [startH, startM] = (pickupStartTime as string).split(':').map(Number);
    const [endH,   endM]   = (pickupEndTime   as string).split(':').map(Number);

    const startDT = new Date(pickupStartDate);
    startDT.setHours(startH, startM, 0);

    const endDT = new Date(pickupEndDate);
    endDT.setHours(endH, endM, 0);

    const payload: OfferRequestDTO = {
      title,
      description,
      category,
      originalPrice:     +originalPrice,
      discountedPrice:   +discountedPrice,
      quantityAvailable: +quantityAvailable,
      pickupStartTime:   startDT.toISOString().slice(0, 19),
      pickupEndTime:     endDT.toISOString().slice(0, 19),
    };

    this.offerService
      .createOffer(this.vendorId, payload, this.selectedFile ?? undefined)
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.snackBar.open('✅ Offer published successfully!', 'Close', {
            duration: 4000,
            panelClass: ['snack-success']
          });
          // ✅ Reset propre — aucun champ rouge après succès
          this.resetFormClean();
        },
        error: err => {
          this.isLoading = false;
          this.snackBar.open('❌ Error publishing offer. Please try again.', 'Close', {
            duration: 4000,
            panelClass: ['snack-error']
          });
          console.error(err);
        }
      });
  }
}