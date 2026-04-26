import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { Offer, OfferFormValue } from '../../../models/offer.model';
import { AuthService } from '../../../../../core/services/auth.service';
import { NotificationService } from '../../../../../core/services/notification.service';
import { OfferService } from '../../../services/offer.service';

@Component({
  selector: 'app-offer-form',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './offer-form.component.html',
  styleUrl: './offer-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OfferFormComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly offerService = inject(OfferService);
  private readonly notificationService = inject(NotificationService);
  private readonly authService = inject(AuthService);

  readonly canManage = computed(() => this.authService.currentRole() === 'ADMIN');
  readonly editingOfferId = signal<number | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly imagePreviewUrl = signal<string | null>(null);
  readonly categories = [
    { value: 'BAKERY', label: 'Bakery' },
    { value: 'PASTRY', label: 'Pastry' },
    { value: 'RESTAURANT', label: 'Restaurant' },
    { value: 'SUPERMARKET', label: 'Supermarket' },
    { value: 'FRUITS_VEGETABLES', label: 'Fruits & Vegetables' },
  ];

  selectedImageFile: File | null = null;

  readonly offerForm = this.formBuilder.group(
    {
      title: ['', [Validators.required, Validators.maxLength(120)]],
      description: ['', [Validators.required, Validators.maxLength(1000)]],
      originalPrice: [0, [Validators.required, Validators.min(0.01)]],
      discountedPrice: [0, [Validators.required, Validators.min(0.01)]],
      quantityAvailable: [1, [Validators.required, Validators.min(1)]],
      category: ['', [Validators.required, Validators.maxLength(80)]],
      pickupStartTime: ['', [Validators.required]],
      pickupEndTime: ['', [Validators.required]],
    },
    {
      validators: [this.validPickupWindowValidator],
    },
  );

  get isEditMode(): boolean {
    return this.editingOfferId() !== null;
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isNaN(id) && id > 0) {
      this.editingOfferId.set(id);
      this.loadOffer(id);
    }
  }

  onImageSelected(event: Event): void {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0] ?? null;
    this.selectedImageFile = file;

    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () =>
      this.imagePreviewUrl.set(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  }

  saveOffer(): void {
    if (!this.canManage()) {
      return;
    }

    this.offerForm.markAllAsTouched();
    if (this.offerForm.invalid) {
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const payload = this.toPayload();
    const request = this.isEditMode
      ? this.offerService.updateOffer(
          this.editingOfferId() as number,
          payload,
          this.selectedImageFile,
        )
      : this.offerService.createOffer(payload, this.selectedImageFile);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (offer) => {
        this.notificationService.success(
          this.isEditMode ? 'Offer updated successfully.' : 'Offer created successfully.',
        );
        this.isSaving.set(false);
        void this.router.navigate(['/admin/offers', offer.id]);
      },
      error: (error) => {
        this.errorMessage.set(this.extractErrorMessage(error, 'Unable to save offer.'));
        this.isSaving.set(false);
      },
    });
  }

  private loadOffer(id: number): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.offerService
      .getOfferById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (offer) => {
          this.patchForm(offer);
          this.imagePreviewUrl.set(offer.imageUrl ?? null);
          this.isLoading.set(false);
        },
        error: (error) => {
          this.errorMessage.set(this.extractErrorMessage(error, 'Unable to load offer details.'));
          this.isLoading.set(false);
        },
      });
  }

  private patchForm(offer: Offer): void {
    this.offerForm.patchValue({
      title: offer.title,
      description: offer.description,
      originalPrice: offer.originalPrice,
      discountedPrice: offer.discountedPrice,
      quantityAvailable: offer.quantityAvailable,
      category: offer.category,
      pickupStartTime: this.toDatetimeLocalValue(offer.pickupStartTime),
      pickupEndTime: this.toDatetimeLocalValue(offer.pickupEndTime),
    });
  }

  private toPayload(): OfferFormValue {
    const value = this.offerForm.getRawValue();

    return {
      title: value.title ?? '',
      description: value.description ?? '',
      originalPrice: Number(value.originalPrice),
      discountedPrice: Number(value.discountedPrice),
      quantityAvailable: Number(value.quantityAvailable),
      category: value.category ?? '',
      pickupStartTime: new Date(value.pickupStartTime ?? '').toISOString(),
      pickupEndTime: new Date(value.pickupEndTime ?? '').toISOString(),
    };
  }

  private toDatetimeLocalValue(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return '';
    }

    const offsetInMs = date.getTimezoneOffset() * 60_000;
    return new Date(date.getTime() - offsetInMs).toISOString().slice(0, 16);
  }

  private validPickupWindowValidator(group: AbstractControl): ValidationErrors | null {
    const start = group.get('pickupStartTime')?.value;
    const end = group.get('pickupEndTime')?.value;

    if (!start || !end) {
      return null;
    }

    const startDate = new Date(start);
    const endDate = new Date(end);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return { invalidDate: true };
    }

    return endDate > startDate ? null : { invalidPickupWindow: true };
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return fallback;
    }

    if (typeof error.error.message === 'string' && error.error.message.trim()) {
      return error.error.message;
    }

    return fallback;
  }
}
