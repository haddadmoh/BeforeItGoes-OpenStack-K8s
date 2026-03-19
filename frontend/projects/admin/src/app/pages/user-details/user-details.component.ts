import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { UserDetailsResponseDto } from '../../core/models/user.model';
import { UserApiService } from '../../core/services/user-api.service';

@Component({
  selector: 'app-user-details',
  imports: [CommonModule, RouterLink],
  templateUrl: './user-details.component.html',
  styleUrl: './user-details.component.scss',
})
export class UserDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly userApiService = inject(UserApiService);

  user: UserDetailsResponseDto | null = null;
  isLoading = true;
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    this.loadUser();
  }

  blockUser(): void {
    if (!this.user || !window.confirm(`Block user "${this.user.fullName}"?`)) {
      return;
    }

    this.isSubmitting = true;
    this.userApiService.blockUser(this.user.id).subscribe({
      next: (response) => {
        this.successMessage = response.message;
        this.isSubmitting = false;
        this.loadUser();
      },
      error: (error) => {
        this.errorMessage = this.extractErrorMessage(error, 'Unable to block the user.');
        this.isSubmitting = false;
      },
    });
  }

  unblockUser(): void {
    if (!this.user) {
      return;
    }

    this.isSubmitting = true;
    this.userApiService.unblockUser(this.user.id).subscribe({
      next: (response) => {
        this.successMessage = response.message;
        this.isSubmitting = false;
        this.loadUser();
      },
      error: (error) => {
        this.errorMessage = this.extractErrorMessage(error, 'Unable to unblock the user.');
        this.isSubmitting = false;
      },
    });
  }

  private loadUser(): void {
    const userId = Number(this.route.snapshot.paramMap.get('id'));
    this.isLoading = true;
    this.errorMessage = '';

    this.userApiService.getUserById(userId).subscribe({
      next: (user) => {
        this.user = user;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = this.extractErrorMessage(error, 'Unable to load user details.');
        this.isLoading = false;
      },
    });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return fallback;
    }

    if (typeof error.error.message === 'string' && error.error.message.trim()) {
      return error.error.message;
    }

    return fallback;
  }
}
