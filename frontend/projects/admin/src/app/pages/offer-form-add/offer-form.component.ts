import { Component, inject, OnInit, DestroyRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { OfferService } from '../../core/services/offer.service';
import { SubscriptionPlan, SubscriptionPlanService } from '../../core/services/subscription-plan.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ChangeDetectorRef } from '@angular/core';
import { Location } from '@angular/common';
// ✅ Validator date future
export function futureDateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;

    const inputDate = new Date(control.value);
    const today = new Date();

    // 🔥 Supprimer l'heure (mettre à 00:00:00)
    inputDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    return inputDate < today ? { pastDate: true } : null;
  };
}

// ✅ Validator date fin > date début
export const endDateAfterStartDateValidator: ValidatorFn = (group: AbstractControl) => {
  const start = group.get('startDate')?.value;
  const end = group.get('endDate')?.value;
  if (!start || !end) return null;
  return new Date(end) > new Date(start) ? null : { endBeforeStart: true };
};

// ✅ Validator alphanumérique
export function alphaNumericValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    const valid = /^[a-zA-Z0-9\s]+$/.test(control.value);
    return valid ? null : { notAlphaNumeric: true };
  };
}

@Component({
  selector: 'app-offer-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './offer-form.component.html',
  styleUrls: ['./offer-form.component.scss'],
})
export class OfferFormComponent implements OnInit {

  private fb = inject(FormBuilder);
  private offerService = inject(OfferService);
  private planService = inject(SubscriptionPlanService);
  private destroyRef = inject(DestroyRef);
  private location = inject(Location);

private cdr = inject(ChangeDetectorRef);
  offerForm!: FormGroup;
  subscriptionPlans: SubscriptionPlan[] = [];

  successMessage = '';
  errorMessage = '';
  isLoading = false;

  ngOnInit(): void {
    this.offerForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(50), alphaNumericValidator()]],
      description: ['', [Validators.required]],
      discountPercentage: [null, [Validators.required, Validators.min(1), Validators.max(100)]],
      startDate: ['', [Validators.required, futureDateValidator()]],
      endDate: ['', [Validators.required, futureDateValidator()]],
      subscriptionPlanId: [null, Validators.required],
    }, { validators: endDateAfterStartDateValidator });

    this.loadSubscriptionPlans();
  }

  loadSubscriptionPlans() {
    this.planService.getAllWithOffers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (plans) => {
          console.log('Plans chargés:', plans);
          this.subscriptionPlans = plans;
        },
        error: (err) => console.error('Erreur plans:', err)
      });
  }

  submitOffer() {
    console.log('CLICK');
    console.log('VALID ?', this.offerForm.valid);
    console.log('FORM:', this.offerForm.value);

    if (this.offerForm.invalid) {
      console.log('❌ FORMULAIRE INVALIDE');

      Object.keys(this.offerForm.controls).forEach(key => {
        const control = this.offerForm.get(key);
        if (control?.invalid) {
          console.log('⛔', key, control.errors);
        }
      });

      return;
    }

    this.isLoading = true;

    const formValue = this.offerForm.value;

    const offer = {
      title: formValue.title,
      description: formValue.description,
      discountPercentage: formValue.discountPercentage,
      startDate: formValue.startDate,
      endDate: formValue.endDate,
      subscriptionPlan: {
        idSubscriptionPlan: formValue.subscriptionPlanId,
        name: ''
      }
    };

    console.log('📤 Offre envoyée:', offer);

    this.offerService.createOffer(offer)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          console.log('✅ Succès backend:', res);

          // ✅ Message succès
          this.successMessage = 'Offre créée avec succès !';
          this.errorMessage = '';

          // ✅ Scroll automatique vers le message
          window.scrollTo({ top: 0, behavior: 'smooth' });

          // ✅ Disparition auto après 3s
          setTimeout(() => {
            this.successMessage = '';
          }, 3000);

          // ✅ Reset form
          this.offerForm.reset();

          this.isLoading = false;
        },

        error: (err) => {
          console.error('❌ Erreur backend:', err);

          this.errorMessage = 'Erreur lors de la création de l’offre.';
          this.successMessage = '';
          this.cdr.detectChanges();
          // 🔥 Scroll aussi en cas d’erreur
          window.scrollTo({ top: 0, behavior: 'smooth' });

          // 🔥 Disparition auto erreur
          setTimeout(() => {
            this.errorMessage = '';
          }, 4000);

          this.isLoading = false;
        }
      });
  }
  goBack(): void {
  this.location.back();
}
}
