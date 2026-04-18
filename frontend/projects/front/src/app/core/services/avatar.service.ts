import { Injectable, signal } from '@angular/core';

import { AvatarConfig, DEFAULT_AVATAR_CONFIG, normalizeAvatarConfig } from '../models/avatar.model';

const STORAGE_KEY = 'beforeitgoes.front.avatar';

@Injectable({ providedIn: 'root' })
export class AvatarService {
  private readonly storageHandler = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) {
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
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAvatar));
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

    const rawValue = localStorage.getItem(STORAGE_KEY);
    if (!rawValue) {
      return DEFAULT_AVATAR_CONFIG;
    }

    try {
      return normalizeAvatarConfig(JSON.parse(rawValue) as Partial<AvatarConfig>);
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return DEFAULT_AVATAR_CONFIG;
    }
  }
}
