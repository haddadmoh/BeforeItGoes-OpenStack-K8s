import {
  AfterViewInit,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  HostBinding,
  NgZone,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { auditTime, fromEvent } from 'rxjs';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';

import { FrontLayoutService } from '../../core/services/front-layout.service';
import { AuthService } from '../../core/services/auth.service';

const STICKY_THRESHOLD = 445;

@Component({
  selector: 'app-header',
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent implements AfterViewInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly ngZone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  readonly layoutService = inject(FrontLayoutService);
  readonly authService = inject(AuthService);
  readonly mobileMenuOpen = computed(() => this.layoutService.mobileMenuOpen());
  readonly isAuthenticated = computed(() => this.authService.isAuthenticated());
  readonly canAccessAdmin = computed(() => this.authService.canAccessAdmin());
  @HostBinding('class.is-sticky') isSticky = false;

  ngAfterViewInit(): void {
    const headerElement = this.host.nativeElement.querySelector('header');

    if (!headerElement || typeof window === 'undefined') {
      return;
    }

    this.updateHeaderHeight(headerElement);
    this.bindHeaderResize(headerElement);
    this.bindStickyScroll(headerElement);
    this.updateStickyState(headerElement);
  }

  toggleMobileMenu(): void {
    this.layoutService.toggleMobileMenu();
  }

  closeMobileMenu(): void {
    this.layoutService.closeMobileMenu();
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.closeMobileMenu();
      void this.router.navigate(['/sign-in']);
    });
  }

  openAdminPortal(): void {
    this.authService.redirectToAdminPortal();
    this.closeMobileMenu();
  }

  private bindHeaderResize(headerElement: HTMLElement): void {
    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    this.ngZone.runOutsideAngular(() => {
      const resizeObserver = new ResizeObserver(() => {
        if (!this.isSticky) {
          this.ngZone.run(() => this.updateHeaderHeight(headerElement));
        }
      });

      resizeObserver.observe(headerElement);
      this.destroyRef.onDestroy(() => resizeObserver.disconnect());
    });
  }

  private bindStickyScroll(headerElement: HTMLElement): void {
    this.ngZone.runOutsideAngular(() => {
      let lastScrollY = 0;
      const checkScroll = () => {
        const currentScrollY = window.scrollY;
        if (Math.abs(currentScrollY - lastScrollY) > 50) {
          lastScrollY = currentScrollY;
          this.ngZone.run(() => this.updateStickyState(headerElement));
        }
      };

      window.addEventListener('scroll', checkScroll, { passive: true });
      this.destroyRef.onDestroy(() => window.removeEventListener('scroll', checkScroll));
    });
  }

  private updateHeaderHeight(headerElement: HTMLElement): void {
    this.layoutService.setHeaderHeight(headerElement.offsetHeight);
  }

  private updateStickyState(headerElement: HTMLElement): void {
    const shouldStick = window.scrollY > STICKY_THRESHOLD;

    if (shouldStick === this.isSticky) {
      return;
    }

    this.isSticky = shouldStick;
    
    if (!shouldStick) {
      this.updateHeaderHeight(headerElement);
    }
  }
}
