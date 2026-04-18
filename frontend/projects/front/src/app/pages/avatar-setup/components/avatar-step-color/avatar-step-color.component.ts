import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { AVATAR_COLOR_OPTIONS } from '../../../../core/models/avatar.model';

@Component({
  selector: 'app-avatar-step-color',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './avatar-step-color.component.html',
  styleUrl: './avatar-step-color.component.scss',
})
export class AvatarStepColorComponent {
  @Input({ required: true }) form!: FormGroup;

  readonly options = AVATAR_COLOR_OPTIONS;

  selectColor(value: string): void {
    this.form.get('color')?.setValue(value.toUpperCase());
    this.form.get('color')?.markAsDirty();
    this.form.get('color')?.markAsTouched();
  }

  handleColorPicker(event: Event): void {
    this.selectColor((event.target as HTMLInputElement).value);
  }

  isSelected(value: string): boolean {
    return this.form.get('color')?.value === value;
  }
}
