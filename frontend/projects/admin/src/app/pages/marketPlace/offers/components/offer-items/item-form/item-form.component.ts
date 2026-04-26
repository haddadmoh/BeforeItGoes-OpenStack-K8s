import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { inject } from '@angular/core';

import { OfferItem, OfferItemFormValue } from '../../../../models/offer-item.model';

@Component({
  selector: 'app-item-form',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './item-form.component.html',
  styleUrl: './item-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ItemFormComponent {
  private readonly formBuilder = inject(FormBuilder);

  readonly mode = input<'create' | 'update'>('create');
  readonly initialValue = input<OfferItem | null>(null);
  readonly isSaving = input(false);

  readonly submitted = output<OfferItemFormValue>();
  readonly cancelled = output<void>();

  readonly itemForm = this.formBuilder.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    quantity: [1, [Validators.required, Validators.min(1)]],
  });

  constructor() {
    effect(() => {
      const value = this.initialValue();

      this.itemForm.reset({
        name: value?.name ?? '',
        quantity: value?.quantity ?? 1,
      });
    });
  }

  submit(): void {
    this.itemForm.markAllAsTouched();
    if (this.itemForm.invalid) {
      return;
    }

    this.submitted.emit({
      name: this.itemForm.controls.name.value?.trim() ?? '',
      quantity: Number(this.itemForm.controls.quantity.value ?? 0),
    });
  }

  cancel(): void {
    this.cancelled.emit();
  }
}
