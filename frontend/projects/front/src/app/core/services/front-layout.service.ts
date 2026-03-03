import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class FrontLayoutService {
  readonly mobileMenuOpen = signal(false);
  readonly headerHeight = signal(0);

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  setHeaderHeight(height: number): void {
    this.headerHeight.set(Math.max(0, Math.round(height)));
  }
}
