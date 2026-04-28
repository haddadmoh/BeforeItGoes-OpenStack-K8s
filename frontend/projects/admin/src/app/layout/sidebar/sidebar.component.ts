import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AdminTemplateService } from '../../core/services/admin-template.service';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  private readonly router          = inject(Router);
  private readonly destroyRef      = inject(DestroyRef);
  private readonly templateService = inject(AdminTemplateService);

  private readonly currentUrl = signal(this.router.url);

  readonly usersExpanded = signal(this.router.url.startsWith('/admin/users'));
  readonly donationsExpanded = signal(
    this.router.url.startsWith('/admin/donations') || this.router.url.startsWith('/admin/associations'),
  );
  readonly recyclingExpanded = signal(this.router.url.startsWith('/admin/recycling'));
  readonly collectionsExpanded = signal(this.router.url.startsWith('/admin/collections'));
  readonly eventsExpanded = signal(this.router.url.startsWith('/admin/events'));

  readonly isDashboardActive = computed(() => this.currentUrl().startsWith('/admin/dashboard'));
  readonly isUsersActive = computed(() => this.currentUrl().startsWith('/admin/users'));
  readonly isReclamationsActive = computed(() => this.currentUrl().startsWith('/admin/reclamations'));
  readonly isSubscriptionsActive = computed(() => this.currentUrl() === '/admin/subscriptions');
  readonly isDonationsActive = computed(() => {
    const currentUrl = this.currentUrl();
    return currentUrl.startsWith('/admin/donations') || currentUrl.startsWith('/admin/associations');
  });
  readonly isRecyclingActive = computed(() => this.currentUrl().startsWith('/admin/recycling'));
  readonly isCollectionsActive = computed(() => this.currentUrl().startsWith('/admin/collections'));
  readonly isEventsActive = computed(() => this.currentUrl().startsWith('/admin/events'));

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        this.currentUrl.set(event.urlAfterRedirects);
        this.usersExpanded.set(event.urlAfterRedirects.startsWith('/admin/users'));
        this.donationsExpanded.set(
          event.urlAfterRedirects.startsWith('/admin/donations')
            || event.urlAfterRedirects.startsWith('/admin/associations'),
        );
        this.recyclingExpanded.set(event.urlAfterRedirects.startsWith('/admin/recycling'));
        this.collectionsExpanded.set(event.urlAfterRedirects.startsWith('/admin/collections'));
        this.eventsExpanded.set(event.urlAfterRedirects.startsWith('/admin/events'));
        this.templateService.closeSidebarOnMobile();
      });
  }

  toggleUsersMenu(): void {
    this.usersExpanded.update((v) => !v);
  }

  toggleDonationsMenu(): void {
    this.donationsExpanded.update((v) => !v);
  }

  toggleRecyclingMenu(): void {
    this.recyclingExpanded.update((expanded) => !expanded);
  }

  toggleCollectionsMenu(): void {
    this.collectionsExpanded.update((expanded) => !expanded);
  }

  toggleEventsMenu(): void {
    this.eventsExpanded.update((v) => !v);
  }
}
