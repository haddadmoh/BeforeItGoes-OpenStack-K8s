import { CommonModule } from '@angular/common';
import { Component, DestroyRef, EventEmitter, Input, OnInit, Output, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  AVATAR_ACCESSORY_OPTIONS,
  AVATAR_ANIMATION_OPTIONS,
  AVATAR_COLOR_OPTIONS,
  AVATAR_EYE_OPTIONS,
  AVATAR_MOUTH_OPTIONS,
  AVATAR_TYPE_OPTIONS,
  AvatarAccessory,
  AvatarAnimation,
  AvatarConfig,
  AvatarEyeStyle,
  AvatarMouthStyle,
  AvatarType,
  DEFAULT_AVATAR_CONFIG,
  isValidAvatarColor,
  normalizeAvatarConfig,
} from '../../../core/models/avatar.model';
import { AvatarDisplayComponent } from '../avatar-display/avatar-display.component';

const HEX_COLOR_PATTERN = /^#[0-9A-F]{6}$/i;

@Component({
  selector: 'app-avatar-editor',
  imports: [CommonModule, ReactiveFormsModule, AvatarDisplayComponent],
  templateUrl: './avatar-editor.component.html',
  styleUrl: './avatar-editor.component.scss',
})
export class AvatarEditorComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private initialAvatar = DEFAULT_AVATAR_CONFIG;

  @Input() submitLabel = 'Save Avatar';
  @Input() busy = false;
  @Input() showCancel = true;
  @Input() set avatar(value: AvatarConfig | null | undefined) {
    const normalizedAvatar = normalizeAvatarConfig(value);
    this.initialAvatar = normalizedAvatar;
    this.avatarForm.reset(normalizedAvatar, { emitEvent: false });
    this.previewAvatar.set(normalizedAvatar);
  }

  @Output() readonly saved = new EventEmitter<AvatarConfig>();
  @Output() readonly cancelled = new EventEmitter<void>();
  @Output() readonly changed = new EventEmitter<AvatarConfig>();

  readonly typeOptions = AVATAR_TYPE_OPTIONS;
  readonly colorOptions = AVATAR_COLOR_OPTIONS;
  readonly eyeOptions = AVATAR_EYE_OPTIONS;
  readonly mouthOptions = AVATAR_MOUTH_OPTIONS;
  readonly accessoryOptions = AVATAR_ACCESSORY_OPTIONS;
  readonly animationOptions = AVATAR_ANIMATION_OPTIONS;

  readonly avatarForm = this.formBuilder.nonNullable.group({
    type: [DEFAULT_AVATAR_CONFIG.type, Validators.required],
    color: [DEFAULT_AVATAR_CONFIG.color, [Validators.required, Validators.pattern(HEX_COLOR_PATTERN)]],
    eyes: [DEFAULT_AVATAR_CONFIG.eyes, Validators.required],
    mouth: [DEFAULT_AVATAR_CONFIG.mouth, Validators.required],
    accessory: [DEFAULT_AVATAR_CONFIG.accessory, Validators.required],
    background: [DEFAULT_AVATAR_CONFIG.background, Validators.required],
    animation: [DEFAULT_AVATAR_CONFIG.animation, Validators.required],
  });

  readonly previewAvatar = signal<AvatarConfig>(DEFAULT_AVATAR_CONFIG);
  readonly avatarJson = computed(() => JSON.stringify(this.previewAvatar(), null, 2));

  ngOnInit(): void {
    this.previewAvatar.set(this.initialAvatar);

    this.avatarForm.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      const nextAvatar = this.buildPreviewAvatar(value);
      this.previewAvatar.set(nextAvatar);
      this.changed.emit(nextAvatar);
    });
  }

  selectType(value: AvatarType): void {
    this.avatarForm.controls.type.setValue(value);
  }

  selectEyes(value: AvatarEyeStyle): void {
    this.avatarForm.controls.eyes.setValue(value);
  }

  selectMouth(value: AvatarMouthStyle): void {
    this.avatarForm.controls.mouth.setValue(value);
  }

  selectAccessory(value: AvatarAccessory): void {
    this.avatarForm.controls.accessory.setValue(value);
  }

  selectAnimation(value: AvatarAnimation): void {
    this.avatarForm.controls.animation.setValue(value);
  }

  selectPaletteColor(color: string): void {
    this.avatarForm.controls.color.setValue(color.toUpperCase());
    this.avatarForm.controls.color.markAsDirty();
    this.avatarForm.controls.color.markAsTouched();
  }

  handleColorPicker(event: Event): void {
    const color = (event.target as HTMLInputElement).value;
    this.selectPaletteColor(color);
  }

  resetToDefault(): void {
    this.avatarForm.reset(DEFAULT_AVATAR_CONFIG);
    this.previewAvatar.set(DEFAULT_AVATAR_CONFIG);
    this.changed.emit(DEFAULT_AVATAR_CONFIG);
  }

  cancel(): void {
    this.cancelled.emit();
  }

  submit(): void {
    if (this.avatarForm.invalid) {
      this.avatarForm.markAllAsTouched();
      return;
    }

    const avatar = normalizeAvatarConfig(this.avatarForm.getRawValue());
    this.previewAvatar.set(avatar);
    this.saved.emit(avatar);
  }

  formatChoiceLabel(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1).replace(/-/g, ' ');
  }

  private buildPreviewAvatar(value: Partial<AvatarConfig>): AvatarConfig {
    const color = isValidAvatarColor(value.color) ? value.color.toUpperCase() : this.previewAvatar().color;

    return normalizeAvatarConfig({
      ...value,
      color,
    });
  }
}
