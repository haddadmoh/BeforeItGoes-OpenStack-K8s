import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime } from 'rxjs';

import { UserListResponseDto, UserRole, UserStatus } from '../../core/models/user.model';
import { UserApiService } from '../../core/services/user-api.service';

@Component({
  selector: 'app-users',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(FormBuilder);
  private readonly userApiService = inject(UserApiService);

  readonly roles = ['ADMIN', 'CLIENT', 'VENDOR', 'RECYCLE_PARTNER'];
  readonly statuses = ['ACTIVE', 'BLOCKED', 'SUSPENDED'];

  users: UserListResponseDto[] = [];
  isLoading = true;
  activeActionUserId: number | null = null;
  errorMessage = '';
  successMessage = '';

  readonly filterForm = this.formBuilder.group({
    query: [''],
    role: [''],
    status: [''],
  });

  ngOnInit(): void {
    this.loadUsers();

    this.filterForm.valueChanges
      .pipe(debounceTime(250), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadUsers());
  }

  loadUsers(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.userApiService
      .getUsers({
        query: this.filterForm.controls.query.value ?? '',
        role: ((this.filterForm.controls.role.value ?? '') as UserRole | '') ?? '',
        status: ((this.filterForm.controls.status.value ?? '') as UserStatus | '') ?? '',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (users) => {
          this.users = users;
          this.isLoading = false;
        },
        error: (error) => {
          this.errorMessage = this.extractErrorMessage(error, 'Unable to load users from the backend.');
          this.isLoading = false;
        },
      });
  }

  blockUser(user: UserListResponseDto): void {
    if (!window.confirm(`Block user "${user.fullName}"?`)) {
      return;
    }

    this.resetAlerts();
    this.activeActionUserId = user.id;

    this.userApiService
      .blockUser(user.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.successMessage = response.message;
          this.activeActionUserId = null;
          this.loadUsers();
        },
        error: (error) => {
          this.errorMessage = this.extractErrorMessage(error, 'Unable to block the user.');
          this.activeActionUserId = null;
        },
      });
  }

  unblockUser(user: UserListResponseDto): void {
    this.resetAlerts();
    this.activeActionUserId = user.id;

    this.userApiService
      .unblockUser(user.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.successMessage = response.message;
          this.activeActionUserId = null;
          this.loadUsers();
        },
        error: (error) => {
          this.errorMessage = this.extractErrorMessage(error, 'Unable to unblock the user.');
          this.activeActionUserId = null;
        },
      });
  }

  clearFilters(): void {
    this.filterForm.reset({
      query: '',
      role: '',
      status: '',
    });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return fallback;
    }

    if (typeof error.error.message === 'string' && error.error.message.trim()) {
      return error.error.message;
    }

    if (error.error.fields && typeof error.error.fields === 'object') {
      const messages = Object.values(error.error.fields).filter(
        (value): value is string => typeof value === 'string',
      );

      if (messages.length > 0) {
        return messages.join(' ');
      }
    }

    return fallback;
  }

  private resetAlerts(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }
}
