import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { UserDetailsResponseDto } from '../../core/models/user.model';
import { UserApiService } from '../../core/services/user-api.service';

type DetailField = { label: string; value: string | number | null | undefined };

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

  get isClient(): boolean {
    return this.user?.role === 'CLIENT';
  }

  get isVendor(): boolean {
    return this.user?.role === 'VENDOR';
  }

  get isRecyclePartner(): boolean {
    return this.user?.role === 'RECYCLE_PARTNER';
  }

  get heroTitle(): string {
    if (this.isVendor) {
      return 'Store Profile';
    }

    if (this.isRecyclePartner) {
      return 'Recycle Partner Profile';
    }

    return 'Client Profile';
  }

  get profileInitial(): string {
    const source = this.user?.fullName?.trim();
    return source ? source.charAt(0).toUpperCase() : 'B';
  }

  get locationLabel(): string {
    return [this.user?.address, this.user?.city, this.user?.postalCode].filter(Boolean).join(', ');
  }

  get generalFields(): DetailField[] {
    if (!this.user) {
      return [];
    }

    return [
      { label: 'Full Name', value: this.user.fullName },
      { label: 'Email', value: this.user.email },
      { label: 'Role', value: this.user.role.replace('_', ' ') },
      { label: 'Status', value: this.user.status },
    ];
  }

  get contactFields(): DetailField[] {
    if (!this.user) {
      return [];
    }

    return [
      { label: 'Phone', value: this.user.phone },
      { label: 'Address', value: this.locationLabel },
    ];
  }

  get roleFields(): DetailField[] {
    if (!this.user) {
      return [];
    }

    if (this.isVendor) {
      return [
        { label: 'Opening Time', value: this.user.openingTime },
        { label: 'Closing Time', value: this.user.closingTime },
        { label: 'Description', value: this.user.description },
      ];
    }

    if (this.isRecyclePartner) {
      return [
        { label: 'Opening Time', value: this.user.openingTime },
        { label: 'Closing Time', value: this.user.closingTime },
        { label: 'Description', value: this.user.description },
      ];
    }

    return [];
  }

  get metadataFields(): DetailField[] {
    if (!this.user) {
      return [];
    }

    return [
      { label: 'Created At', value: this.formatDate(this.user.createdAt) },
      { label: 'Updated At', value: this.formatDate(this.user.updatedAt) },
      { label: 'Blocked At', value: this.formatDate(this.user.blockedAt) },
      { label: 'Last Login', value: this.formatDate(this.user.lastLoginAt) },
      { label: 'Failed Login Attempts', value: this.user.failedLoginAttempts },
    ];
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

  displayValue(value: string | number | null | undefined, fallback = 'Not available'): string {
    if (typeof value === 'number') {
      return String(value);
    }

    const normalized = value?.trim();
    return normalized ? normalized : fallback;
  }

  get formattedSchedule(): string | null {
    if (!this.user?.openingTime || !this.user?.closingTime) {
      return null;
    }

    return `${this.user.openingTime} - ${this.user.closingTime}`;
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

  private formatDate(value: string | null): string | null {
    if (!value) {
      return null;
    }

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toLocaleString();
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
