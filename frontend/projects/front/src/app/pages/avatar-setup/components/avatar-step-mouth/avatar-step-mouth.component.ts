import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { AVATAR_MOUTH_OPTIONS, AvatarMouthStyle } from '../../../../core/models/avatar.model';

@Component({
  selector: 'app-avatar-step-mouth',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './avatar-step-mouth.component.html',
  styleUrl: './avatar-step-mouth.component.scss',
})
export class AvatarStepMouthComponent {
  @Input({ required: true }) form!: FormGroup;

  readonly options = AVATAR_MOUTH_OPTIONS;

  selectMouth(value: AvatarMouthStyle): void {
    this.form.get('mouth')?.setValue(value);
    this.form.get('mouth')?.markAsDirty();
  }

  isSelected(value: AvatarMouthStyle): boolean {
    return this.form.get('mouth')?.value === value;
  }
}
