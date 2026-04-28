import {
  AfterViewInit,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  effect,
  HostBinding,
  HostListener,
  NgZone,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { auditTime, fromEvent } from 'rxjs';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';

import { FrontLayoutService } from '../../core/services/front-layout.service';
import { AuthService } from '../../core/services/auth.service';
import { CurrentUserWeatherDto } from '../../core/models/weather.model';
import { AvatarService } from '../../core/services/avatar.service';
import { WeatherService } from '../../core/services/weather.service';
import { AvatarDisplayComponent } from '../../shared/components/avatar-display/avatar-display.component';
import { TranslationService } from '../../core/services/translation.service';

const STICKY_THRESHOLD = 150;

@Component({
  selector: 'app-header',
  imports: [CommonModule, RouterLink, RouterLinkActive, AvatarDisplayComponent],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent implements AfterViewInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly ngZone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly weatherService = inject(WeatherService);
  private lastWeatherSessionKey: string | null = null;
  readonly layoutService = inject(FrontLayoutService);
  readonly authService = inject(AuthService);
  readonly avatarService = inject(AvatarService);
  readonly translationService = inject(TranslationService);
  readonly mobileMenuOpen = computed(() => this.layoutService.mobileMenuOpen());
  readonly isAuthenticated = computed(() => this.authService.isAuthenticated());
  readonly canAccessAdmin = computed(() => this.authService.canAccessAdmin());
  readonly isVendor = computed(() => this.authService.currentRole() === 'VENDOR');
  readonly isClient = computed(() => this.authService.currentRole() === 'CLIENT');
  readonly currentAvatar = this.avatarService.avatar;
  readonly currentUserName = computed(() => this.authService.currentUserName() || 'My Account');
  readonly currentUserWeather = signal<CurrentUserWeatherDto | null>(null);
  readonly userMenuOpen = signal(false);
  readonly moreMenuOpen = signal(false);
  @HostBinding('class.is-sticky') isSticky = false;

  constructor() {
    effect(
      () => {
        const session = this.authService.session();
        const sessionKey = session ? `${session.userId}:${session.token}` : null;

        if (!sessionKey) {
          this.lastWeatherSessionKey = null;
          this.currentUserWeather.set(null);
          return;
        }

        if (sessionKey === this.lastWeatherSessionKey) {
          return;
        }

        this.lastWeatherSessionKey = sessionKey;
        this.loadCurrentUserWeather();
      },
      { allowSignalWrites: true },
    );
  }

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
    this.closeMoreMenu();
    this.closeUserMenu();
    this.layoutService.toggleMobileMenu();
  }

  closeMobileMenu(): void {
    this.layoutService.closeMobileMenu();
  }

  toggleUserMenu(): void {
    this.closeMoreMenu();
    this.userMenuOpen.update((open) => !open);
  }

  closeUserMenu(): void {
    this.userMenuOpen.set(false);
  }

  toggleMoreMenu(): void {
    this.closeUserMenu();
    this.moreMenuOpen.update((open) => !open);
  }

  closeMoreMenu(): void {
    this.moreMenuOpen.set(false);
  }

  logout(): void {
    this.closeUserMenu();
    this.closeMoreMenu();
    this.authService.logout().subscribe(() => {
      this.closeMobileMenu();
      void this.router.navigate(['/sign-in']);
    });
  }

  switchAccount(): void {
    this.closeUserMenu();
    this.closeMoreMenu();
    this.authService.logout().subscribe(() => {
      this.closeMobileMenu();
      void this.router.navigate(['/quick-login']);
    });
  }

  openAdminPortal(): void {
    this.authService.redirectToAdminPortal();
    this.closeUserMenu();
    this.closeMoreMenu();
    this.closeMobileMenu();
  }

  openProfile(): void {
    this.closeUserMenu();
    this.closeMoreMenu();
    this.closeMobileMenu();
    void this.router.navigate(['/profile']);
  }

  openAvatarSetup(): void {
    this.closeUserMenu();
    this.closeMoreMenu();
    this.closeMobileMenu();
    void this.router.navigate(['/avatar-setup']);
  }

  changeLanguage(event: Event): void {
    const nextLanguage = (event.target as HTMLSelectElement | null)?.value ?? 'en';
    this.translationService.setLanguage(nextLanguage);
  }

  userWeatherLabel(): string {
    const weather = this.currentUserWeather()?.weather;
    if (!weather || weather.temperature == null || weather.windSpeed == null) {
      return '';
    }

    const city = this.currentUserWeather()?.city ?? weather.city ?? 'Local weather';
    const temperature = `${Math.round(weather.temperature)}°C`;
    return [city, temperature].filter(Boolean).join(' ');
  }

  userWeatherHint(): string | null {
    const weather = this.currentUserWeather()?.weather;
    if (!weather || weather.temperature == null || weather.windSpeed == null) {
      return null;
    }

    if (!weather.favorable) {
      return 'Weather caution';
    }

    return weather.conditionLabel;
  }

  @HostListener('document:click', ['$event'])
  handleDocumentClick(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof Node) || this.host.nativeElement.contains(target)) {
      return;
    }

    this.closeUserMenu();
    this.closeMoreMenu();
  }

  @HostListener('document:keydown.escape')
  handleEscapeKey(): void {
    this.closeUserMenu();
    this.closeMoreMenu();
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
      fromEvent(window, 'scroll')
        .pipe(auditTime(16), takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.ngZone.run(() => this.updateStickyState(headerElement)));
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

  private loadCurrentUserWeather(): void {
    this.weatherService.getCurrentUserWeather()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (weather) => {
          this.currentUserWeather.set(
            weather.weather.temperature != null && weather.weather.windSpeed != null ? weather : null,
          );
        },
        error: () => {
          this.currentUserWeather.set(null);
        },
      });
  }
}
