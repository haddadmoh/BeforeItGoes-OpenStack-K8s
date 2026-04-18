import { Component } from '@angular/core';

import { AvatarSetupWizardComponent } from './components/avatar-setup-wizard/avatar-setup-wizard.component';

@Component({
  selector: 'app-avatar-setup',
  imports: [AvatarSetupWizardComponent],
  templateUrl: './avatar-setup.component.html',
  styleUrl: './avatar-setup.component.scss',
})
export class AvatarSetupComponent {}
