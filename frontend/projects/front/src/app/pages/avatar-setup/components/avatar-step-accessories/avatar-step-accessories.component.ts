import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { AVATAR_ACCESSORY_OPTIONS, AvatarAccessory } from '../../../../core/models/avatar.model';

@Component({
  selector: 'app-avatar-step-accessories',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './avatar-step-accessories.component.html',
  styleUrl: './avatar-step-accessories.component.scss',
})
export class AvatarStepAccessoriesComponent {
  @Input({ required: true }) form!: FormGroup;

  readonly options = AVATAR_ACCESSORY_OPTIONS;

  selectAccessory(value: AvatarAccessory): void {
    this.form.get('accessory')?.setValue(value);
    this.form.get('accessory')?.markAsDirty();
  }

  isSelected(value: AvatarAccessory): boolean {
    return this.form.get('accessory')?.value === value;
  }
}
