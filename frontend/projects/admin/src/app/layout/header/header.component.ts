import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { AdminTemplateService } from '../../core/services/admin-template.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  private readonly templateService = inject(AdminTemplateService);
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);
  readonly currentUserName = computed(() => this.authService.currentUserName());

  toggleSidebar(): void {
    this.templateService.toggleSidebar();
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      void this.router.navigate(['/sign-in']);
    });
  }

  openFrontPortal(): void {
    this.authService.openFrontPortal();
  }
}
