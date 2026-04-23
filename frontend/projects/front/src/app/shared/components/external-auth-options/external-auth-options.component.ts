import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, inject } from '@angular/core';

import { ExternalAuthProviderDto } from '../../../core/models/auth.model';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-external-auth-options',
  imports: [CommonModule],
  templateUrl: './external-auth-options.component.html',
  styleUrl: './external-auth-options.component.scss',
})
export class ExternalAuthOptionsComponent implements OnInit {
  private readonly authService = inject(AuthService);

  @Input() heading = 'Continue with a trusted provider';
  @Input() actionPrefix = 'Continue with';
  @Input() app: 'front' | 'admin' = 'front';
  @Input() dividerText = '';

  isLoading = false;
  providers: ExternalAuthProviderDto[] = [];

  get hasProviders(): boolean {
    return this.providers.length > 0;
  }

  ngOnInit(): void {
    this.isLoading = true;

    this.authService.getExternalProviders(this.app).subscribe({
      next: (providers) => {
        this.providers = providers;
        this.isLoading = false;
      },
      error: () => {
        this.providers = [];
        this.isLoading = false;
      },
    });
  }

  start(registrationId: string): void {
    this.authService.startExternalSignIn(registrationId, this.app);
  }
}
