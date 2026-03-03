import { Component, inject } from '@angular/core';

import { AdminTemplateService } from '../../core/services/admin-template.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  private readonly templateService = inject(AdminTemplateService);

  toggleSidebar(): void {
    this.templateService.toggleSidebar();
  }
}
