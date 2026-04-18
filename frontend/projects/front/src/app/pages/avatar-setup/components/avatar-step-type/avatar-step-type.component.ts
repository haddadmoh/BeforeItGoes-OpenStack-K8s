import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { AVATAR_TYPE_OPTIONS, AvatarType } from '../../../../core/models/avatar.model';

@Component({
  selector: 'app-avatar-step-type',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './avatar-step-type.component.html',
  styleUrl: './avatar-step-type.component.scss',
})
export class AvatarStepTypeComponent {
  @Input({ required: true }) form!: FormGroup;

  readonly options = AVATAR_TYPE_OPTIONS;

  selectType(value: AvatarType): void {
    this.form.get('type')?.setValue(value);
    this.form.get('type')?.markAsDirty();
  }

  isSelected(value: AvatarType): boolean {
    return this.form.get('type')?.value === value;
  }
}
