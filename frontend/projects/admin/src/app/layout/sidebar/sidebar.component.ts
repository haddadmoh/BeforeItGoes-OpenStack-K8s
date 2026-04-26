import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AdminTemplateService } from '../../core/services/admin-template.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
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

  readonly isDashboardActive = computed(() =>
    this.currentUrl().startsWith('/admin/dashboard')
  );
  readonly isUsersActive = computed(() =>
    this.currentUrl().startsWith('/admin/users')
  );
  readonly isReclamationsActive = computed(() =>
    this.currentUrl().startsWith('/admin/reclamations')
  );
  // ✅ Nouveau
 
  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        this.currentUrl.set(event.urlAfterRedirects);
        this.usersExpanded.set(event.urlAfterRedirects.startsWith('/admin/users'));
        this.templateService.closeSidebarOnMobile();
      });
  }

  toggleUsersMenu(): void {
    this.usersExpanded.update((expanded) => !expanded);

  }
  isStatsActive(): boolean {
  return this.router.url.includes('/admin/donations/stats');
}


// ── ✅ Donations dépliable ──
readonly donationsExpanded = signal(false);

toggleDonationsMenu(): void {
  this.donationsExpanded.update(v => !v);
}

isDonationsActive(): boolean {
  return this.router.url.startsWith('/admin/donations')
      || this.router.url.startsWith('/admin/associations');
}



}