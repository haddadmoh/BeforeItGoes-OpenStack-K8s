import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { AVATAR_EYE_OPTIONS, AvatarEyeStyle } from '../../../../core/models/avatar.model';

@Component({
  selector: 'app-avatar-step-eyes',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './avatar-step-eyes.component.html',
  styleUrl: './avatar-step-eyes.component.scss',
})
export class AvatarStepEyesComponent {
  @Input({ required: true }) form!: FormGroup;

  readonly options = AVATAR_EYE_OPTIONS;

  selectEyes(value: AvatarEyeStyle): void {
    this.form.get('eyes')?.setValue(value);
    this.form.get('eyes')?.markAsDirty();
  }

  isSelected(value: AvatarEyeStyle): boolean {
    return this.form.get('eyes')?.value === value;
  }
}
