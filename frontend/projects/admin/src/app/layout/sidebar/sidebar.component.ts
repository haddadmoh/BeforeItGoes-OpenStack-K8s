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
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly templateService = inject(AdminTemplateService);

  private readonly currentUrl = signal(this.router.url);

  readonly usersExpanded = signal(this.router.url.startsWith('/admin/users'));
  readonly recyclingExpanded = signal(this.router.url.startsWith('/admin/recycling'));
  readonly collectionsExpanded = signal(this.router.url.startsWith('/admin/collections'));

  readonly isDashboardActive = computed(() => this.currentUrl().startsWith('/admin/dashboard'));
  readonly isUsersActive = computed(() => this.currentUrl().startsWith('/admin/users'));
  readonly isRecyclingActive = computed(() => this.currentUrl().startsWith('/admin/recycling'));
  readonly isCollectionsActive = computed(() => this.currentUrl().startsWith('/admin/collections'));

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        this.currentUrl.set(event.urlAfterRedirects);
        this.usersExpanded.set(event.urlAfterRedirects.startsWith('/admin/users'));
        this.recyclingExpanded.set(event.urlAfterRedirects.startsWith('/admin/recycling'));
        this.collectionsExpanded.set(event.urlAfterRedirects.startsWith('/admin/collections'));
        this.templateService.closeSidebarOnMobile();
      });
  }

  toggleUsersMenu(): void {
    this.usersExpanded.update((expanded) => !expanded);
  }

  toggleRecyclingMenu(): void {
    this.recyclingExpanded.update((expanded) => !expanded);
  }

  toggleCollectionsMenu(): void {
    this.collectionsExpanded.update((expanded) => !expanded);
  }
}