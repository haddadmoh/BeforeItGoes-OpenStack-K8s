import {
  AfterViewInit, Component, DestroyRef,
  ElementRef, HostBinding, NgZone,
  computed, inject,
} from '@angular/core';
import { takeUntilDestroyed }        from '@angular/core/rxjs-interop';
import { auditTime, fromEvent }      from 'rxjs';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { FrontLayoutService }        from '../../core/services/front-layout.service';
import { AuthService }               from 'src/app/core/services/auth.service';
import { NotificationBellComponent } from '../../pages/marketPlace/notifications/components/notification-bell/notification-bell.component';

const STICKY_THRESHOLD = 445;

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    NotificationBellComponent,
  ],
  templateUrl: './header.component.html',
  styleUrl:    './header.component.scss',
})
export class HeaderComponent implements AfterViewInit {

  private readonly host       = inject(ElementRef<HTMLElement>);
  private readonly ngZone     = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  readonly layoutService      = inject(FrontLayoutService);
  readonly authService        = inject(AuthService);
  private  readonly router    = inject(Router);

  readonly mobileMenuOpen = computed(() => this.layoutService.mobileMenuOpen());
  @HostBinding('class.is-sticky') isSticky = false;

  get isLoggedIn(): boolean { return this.authService.isLoggedIn(); }
  get currentUser() { return this.authService.getCurrentUser(); }

  ngAfterViewInit(): void {
    const headerElement = this.host.nativeElement.querySelector('header');
    if (!headerElement || typeof window === 'undefined') return;
    this.updateHeaderHeight(headerElement);
    this.bindHeaderResize(headerElement);
    this.bindStickyScroll(headerElement);
    this.updateStickyState(headerElement);
  }

  toggleMobileMenu(): void { this.layoutService.toggleMobileMenu(); }
  closeMobileMenu(): void  { this.layoutService.closeMobileMenu(); }

  logout(): void {
    this.closeMobileMenu();
    this.authService.logout().subscribe({
      next: () => this.router.navigate(['/login']),
      error: ()  => this.router.navigate(['/login']),
    });
  }

  private bindHeaderResize(headerElement: HTMLElement): void {
    if (typeof ResizeObserver === 'undefined') return;
    this.ngZone.runOutsideAngular(() => {
      const resizeObserver = new ResizeObserver(() => {
        if (!this.isSticky) this.ngZone.run(() => this.updateHeaderHeight(headerElement));
        this.ngZone.run(() => this.updateStickyState(headerElement));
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
    if (shouldStick === this.isSticky) return;
    this.isSticky = shouldStick;
    if (!shouldStick) this.updateHeaderHeight(headerElement);
  }
}
