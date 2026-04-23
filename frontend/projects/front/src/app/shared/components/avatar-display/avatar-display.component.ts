import { CommonModule } from '@angular/common';
import { Component, Input, computed, signal } from '@angular/core';

import { AvatarConfig, normalizeAvatarConfig } from '../../../core/models/avatar.model';

@Component({
  selector: 'app-avatar-display',
  imports: [CommonModule],
  templateUrl: './avatar-display.component.html',
  styleUrl: './avatar-display.component.scss',
})
export class AvatarDisplayComponent {
  private readonly avatarInput = signal<AvatarConfig>(normalizeAvatarConfig(null));

  @Input() set avatar(value: AvatarConfig | null | undefined) {
    this.avatarInput.set(normalizeAvatarConfig(value));
  }

  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() hoverable = true;
  @Input() title = 'Avatar preview';

  readonly avatarConfig = computed(() => this.avatarInput());

  get animationClass(): string {
    return `avatar-display--animate-${this.avatarConfig().animation}`;
  }

  get eyeClass(): string {
    return this.avatarConfig().animation === 'blink' ? 'avatar-display__eyes avatar-display__eyes--blink' : 'avatar-display__eyes';
  }

  get bodyColor(): string {
    return this.avatarConfig().color;
  }
}
