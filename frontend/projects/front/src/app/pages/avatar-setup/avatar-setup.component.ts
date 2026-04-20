import { Component, ElementRef, OnInit, inject } from '@angular/core';

import { TranslationService } from '../../core/services/translation.service';
import { AvatarSetupWizardComponent } from './components/avatar-setup-wizard/avatar-setup-wizard.component';

@Component({
  selector: 'app-avatar-setup',
  imports: [AvatarSetupWizardComponent],
  templateUrl: './avatar-setup.component.html',
  styleUrl: './avatar-setup.component.scss',
})
export class AvatarSetupComponent implements OnInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly translationService = inject(TranslationService);

  ngOnInit(): void {
    this.translatePage();
  }

  private translatePage(): void {
    globalThis.setTimeout(() => this.translationService.translatePage(this.host.nativeElement), 200);
  }
}
