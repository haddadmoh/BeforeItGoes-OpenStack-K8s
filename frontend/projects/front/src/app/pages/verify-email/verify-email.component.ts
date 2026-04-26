import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { EmailVerificationResult } from '../../core/models/auth.model';
import { AuthService } from 'src/app/core/services/auth.service';

type VerificationViewState = 'LOADING' | EmailVerificationResult | 'ERROR';

@Component({
  selector: 'app-verify-email',
  imports: [CommonModule, RouterLink],
  templateUrl: './verify-email.component.html',
  styleUrl: './verify-email.component.scss',
})
export class VerifyEmailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);

  state: VerificationViewState = 'LOADING';
  message = 'We are confirming your BeforeItGoes account.';

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token')?.trim();

    if (!token) {
      this.state = 'INVALID_TOKEN';
      this.message = 'This confirmation link is invalid.';
      return;
    }

    this.authService.confirmEmail(token).subscribe({
      next: (response) => {
        this.state = response.result;
        this.message = response.message;
      },
      error: (error) => {
        const result = this.extractResult(error);
        this.state = result;
        this.message = this.extractMessage(
          error,
          result === 'EXPIRED_TOKEN'
            ? 'This confirmation link has expired. Please request a new one.'
            : 'This confirmation link is invalid.',
        );
      },
    });
  }

  get title(): string {
    switch (this.state) {
      case 'VERIFIED':
        return 'Email confirmed';
      case 'EXPIRED_TOKEN':
        return 'Link expired';
      case 'INVALID_TOKEN':
        return 'Invalid link';
      case 'ERROR':
        return 'Verification unavailable';
      default:
        return 'Checking your link';
    }
  }

  get accentClass(): string {
    return this.state === 'VERIFIED' ? 'is-success' : this.state === 'LOADING' ? 'is-loading' : 'is-error';
  }

  private extractResult(error: unknown): Exclude<VerificationViewState, 'LOADING'> {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return 'ERROR';
    }

    const result = error.error.details?.result;
    return result === 'EXPIRED_TOKEN' || result === 'INVALID_TOKEN' ? result : 'ERROR';
  }

  private extractMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return fallback;
    }

    return typeof error.error.message === 'string' && error.error.message.trim() ? error.error.message : fallback;
  }
}
