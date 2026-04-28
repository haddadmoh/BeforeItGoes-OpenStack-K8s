import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthService, RememberedAccount } from '../../core/services/auth.service';
import { TranslationService } from '../../core/services/translation.service';
import { AvatarDisplayComponent } from '../../shared/components/avatar-display/avatar-display.component';
import { UiTranslatePipe } from '../../shared/pipes/ui-translate.pipe';

@Component({
  selector: 'app-quick-login',
  standalone: true,
  imports: [CommonModule, RouterLink, AvatarDisplayComponent, UiTranslatePipe],
  templateUrl: './quick-login.component.html',
  styleUrl: './quick-login.component.scss',
})
export class QuickLoginComponent implements OnInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly translationService = inject(TranslationService);

  rememberedAccounts: RememberedAccount[] = [];
  failedAvatarIds = new Set<number>();
  errorMessage = '';
  loadingUserId: number | null = null;

  ngOnInit(): void {
    this.rememberedAccounts = this.authService.getRememberedAccounts();
    this.translatePage();
  }

  continue(account: RememberedAccount): void {
    this.errorMessage = '';
    this.loadingUserId = account.userId;
    this.authService.quickLogin(account).subscribe({
      next: (response) => {
        this.loadingUserId = null;
        if (response.role === 'ADMIN') {
          this.authService.redirectToAdminPortal(response.token);
          return;
        }

        void this.router.navigate(['/profile']);
      },
      error: () => {
        this.loadingUserId = null;
        this.errorMessage = 'Session expired, please sign in again.';
        void this.router.navigate(['/sign-in'], {
          queryParams: {
            email: account.email,
            reason: 'expired',
          },
        });
      },
    });
  }

  remove(account: RememberedAccount): void {
    this.authService.removeRememberedAccount(account.userId || account.email);
    this.rememberedAccounts = this.authService.getRememberedAccounts();
    this.translatePage();
  }

  initials(account: RememberedAccount): string {
    const source = account.fullName || account.email;
    return source
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || 'U';
  }

  markAvatarFailed(account: RememberedAccount): void {
    this.failedAvatarIds.add(account.userId);
  }

  showImage(account: RememberedAccount): boolean {
    const avatarUrl = account.avatarUrl ?? '';
    const isGeneratedAvatarImage = avatarUrl.startsWith('data:image/svg') || avatarUrl.includes('/avatars/');
    return isGeneratedAvatarImage && !this.failedAvatarIds.has(account.userId);
  }

  private translatePage(): void {
    globalThis.setTimeout(() => this.translationService.translatePage(this.host.nativeElement), 200);
  }
}
