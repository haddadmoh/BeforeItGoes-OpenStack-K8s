import { Injectable, effect, inject, signal } from '@angular/core';

import { AvatarConfig, DEFAULT_AVATAR_CONFIG, normalizeAvatarConfig } from '../models/avatar.model';
import { AuthService } from './auth.service';

const STORAGE_KEY_PREFIX = 'beforeitgoes.front.avatar';

@Injectable({ providedIn: 'root' })
export class AvatarService {
  private readonly authService = inject(AuthService);
  private activeStorageKey = this.currentStorageKey();
  private readonly storageHandler = (event: StorageEvent) => {
    if (event.key !== this.activeStorageKey) {
      return;
    }

    const storedAvatar = this.readStoredAvatar();
    this.avatarState.set(storedAvatar);
    this.wizardState.set(storedAvatar);
  };

  private readonly avatarState = signal<AvatarConfig>(this.readStoredAvatar());
  private readonly wizardState = signal<AvatarConfig>(this.readStoredAvatar());
  readonly avatar = this.avatarState.asReadonly();
  readonly wizardAvatar = this.wizardState.asReadonly();

  constructor() {
    effect(
      () => {
        this.authService.session()?.userId;
        this.activeStorageKey = this.currentStorageKey();
        const storedAvatar = this.readStoredAvatar();
        this.avatarState.set(storedAvatar);
        this.wizardState.set(storedAvatar);
      },
      { allowSignalWrites: true },
    );

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.storageHandler);
    }
  }

  getAvatar(): AvatarConfig {
    return this.avatarState();
  }

  saveAvatar(config: Partial<AvatarConfig> | AvatarConfig): AvatarConfig {
    const nextAvatar = normalizeAvatarConfig(config);
    this.avatarState.set(nextAvatar);
    this.wizardState.set(nextAvatar);

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(this.activeStorageKey, JSON.stringify(nextAvatar));
    }

    const userId = this.authService.session()?.userId;
    if (userId) {
      this.authService.updateRememberedAccountAvatar(userId, nextAvatar);
    }

    return nextAvatar;
  }

  resetAvatar(): void {
    this.saveAvatar(DEFAULT_AVATAR_CONFIG);
  }

  beginWizard(): AvatarConfig {
    const nextAvatar = this.avatarState();
    this.wizardState.set(nextAvatar);
    return nextAvatar;
  }

  updateWizard(config: Partial<AvatarConfig> | AvatarConfig): AvatarConfig {
    const nextAvatar = normalizeAvatarConfig({
      ...this.wizardState(),
      ...config,
    });
    this.wizardState.set(nextAvatar);
    return nextAvatar;
  }

  commitWizard(): AvatarConfig {
    return this.saveAvatar(this.wizardState());
  }

  discardWizard(): void {
    this.wizardState.set(this.avatarState());
  }

  private readStoredAvatar(): AvatarConfig {
    if (typeof localStorage === 'undefined') {
      return DEFAULT_AVATAR_CONFIG;
    }

    const rawValue = localStorage.getItem(this.activeStorageKey);
    if (!rawValue) {
      return DEFAULT_AVATAR_CONFIG;
    }

    try {
      return normalizeAvatarConfig(JSON.parse(rawValue) as Partial<AvatarConfig>);
    } catch {
      localStorage.removeItem(this.activeStorageKey);
      return DEFAULT_AVATAR_CONFIG;
    }
  }

  private currentStorageKey(): string {
    const userId = this.authService.session()?.userId;
    return userId ? `${STORAGE_KEY_PREFIX}.${userId}` : `${STORAGE_KEY_PREFIX}.guest`;
  }
}
