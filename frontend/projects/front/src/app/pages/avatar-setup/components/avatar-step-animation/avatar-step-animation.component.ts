import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { AVATAR_ANIMATION_OPTIONS, AvatarAnimation } from '../../../../core/models/avatar.model';

@Component({
  selector: 'app-avatar-step-animation',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './avatar-step-animation.component.html',
  styleUrl: './avatar-step-animation.component.scss',
})
export class AvatarStepAnimationComponent {
  @Input({ required: true }) form!: FormGroup;

  readonly options = AVATAR_ANIMATION_OPTIONS;

  selectAnimation(value: AvatarAnimation): void {
    this.form.get('animation')?.setValue(value);
    this.form.get('animation')?.markAsDirty();
  }

  isSelected(value: AvatarAnimation): boolean {
    return this.form.get('animation')?.value === value;
  }
}
