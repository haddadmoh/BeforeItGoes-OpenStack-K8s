import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';

import {
  ChangePasswordRequestDto,
  UserRequestDto,
  UserResponseDto,
  UserUpdateRequestDto,
} from '../../core/models/user.model';
import { UserApiService } from '../../core/services/user-api.service';

@Component({
  selector: 'app-users',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(FormBuilder);
  private readonly userApiService = inject(UserApiService);

  readonly roles = ['ADMIN', 'CLIENT', 'VENDOR', 'RECYCLE_PARTNER'];
  readonly statuses = ['ACTIVE', 'SUSPENDED'];

  users: UserResponseDto[] = [];
  selectedUser: UserResponseDto | null = null;
  isLoading = true;
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';
  isCreateModalOpen = false;
  isEditModalOpen = false;
  isPwdModalOpen = false;

  readonly userForm = this.formBuilder.group({
    fullName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.minLength(8)]],
    phone: [''],
    address: [''],
    city: [''],
    postalCode: [''],
    role: ['CLIENT', [Validators.required]],
    status: ['ACTIVE', [Validators.required]],
  });

  readonly passwordForm = this.formBuilder.group(
    {
      oldPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [this.matchPasswordsValidator()] },
  );

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.userApiService
      .getUsers()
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

  openCreateModal(): void {
    this.resetAlerts();
    this.selectedUser = null;
    this.isEditModalOpen = false;
    this.isPwdModalOpen = false;
    this.isCreateModalOpen = true;
    this.userForm.reset({
      fullName: '',
      email: '',
      password: '',
      phone: '',
      address: '',
      city: '',
      postalCode: '',
      role: 'CLIENT',
      status: 'ACTIVE',
    });
    this.userForm.controls.password.setValidators([Validators.required, Validators.minLength(8)]);
    this.userForm.controls.password.updateValueAndValidity();
  }

  openEditModal(user: UserResponseDto): void {
    this.resetAlerts();
    this.selectedUser = user;
    this.isCreateModalOpen = false;
    this.isPwdModalOpen = false;
    this.isEditModalOpen = true;
    this.userForm.reset({
      fullName: user.fullName,
      email: user.email,
      password: '',
      phone: user.phone ?? '',
      address: user.address ?? '',
      city: user.city ?? '',
      postalCode: user.postalCode ?? '',
      role: user.role,
      status: user.status,
    });
    this.userForm.controls.password.setValidators([Validators.minLength(8)]);
    this.userForm.controls.password.setValue('');
    this.userForm.controls.password.updateValueAndValidity();
  }

  openPasswordModal(user: UserResponseDto): void {
    this.resetAlerts();
    this.selectedUser = user;
    this.isCreateModalOpen = false;
    this.isEditModalOpen = false;
    this.isPwdModalOpen = true;
    this.passwordForm.reset({
      oldPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
  }

  closeModals(): void {
    this.isCreateModalOpen = false;
    this.isEditModalOpen = false;
    this.isPwdModalOpen = false;
    this.selectedUser = null;
    this.userForm.reset({
      fullName: '',
      email: '',
      password: '',
      phone: '',
      address: '',
      city: '',
      postalCode: '',
      role: 'CLIENT',
      status: 'ACTIVE',
    });
    this.passwordForm.reset({
      oldPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
  }

  submitUser(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.resetAlerts();

    if (this.isCreateModalOpen) {
      const payload: UserRequestDto = {
        fullName: this.userForm.controls.fullName.value ?? '',
        email: this.userForm.controls.email.value ?? '',
        password: this.userForm.controls.password.value ?? '',
        phone: this.userForm.controls.phone.value,
        address: this.userForm.controls.address.value,
        city: this.userForm.controls.city.value,
        postalCode: this.userForm.controls.postalCode.value,
        role: this.userForm.controls.role.value ?? 'CLIENT',
        status: this.userForm.controls.status.value ?? 'ACTIVE',
      };

      this.userApiService
        .createUser(payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.successMessage = 'User created successfully.';
            this.isSubmitting = false;
            this.closeModals();
            this.loadUsers();
          },
          error: (error) => {
            this.errorMessage = this.extractErrorMessage(error, 'Unable to create the user.');
            this.isSubmitting = false;
          },
        });

      return;
    }

    if (!this.selectedUser) {
      this.errorMessage = 'No user selected for update.';
      this.isSubmitting = false;
      return;
    }

    const payload: UserUpdateRequestDto = {
      fullName: this.userForm.controls.fullName.value ?? '',
      email: this.userForm.controls.email.value ?? '',
      phone: this.userForm.controls.phone.value,
      address: this.userForm.controls.address.value,
      city: this.userForm.controls.city.value,
      postalCode: this.userForm.controls.postalCode.value,
      role: this.userForm.controls.role.value ?? 'CLIENT',
      status: this.userForm.controls.status.value ?? 'ACTIVE',
    };

    this.userApiService
      .updateUser(this.selectedUser.id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage = 'User updated successfully.';
          this.isSubmitting = false;
          this.closeModals();
          this.loadUsers();
        },
        error: (error) => {
          this.errorMessage = this.extractErrorMessage(error, 'Unable to update the user.');
          this.isSubmitting = false;
        },
      });
  }

  submitPasswordChange(): void {
    if (this.passwordForm.invalid || !this.selectedUser) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.resetAlerts();

    const payload: ChangePasswordRequestDto = {
      oldPassword: this.passwordForm.controls.oldPassword.value ?? '',
      newPassword: this.passwordForm.controls.newPassword.value ?? '',
      confirmPassword: this.passwordForm.controls.confirmPassword.value ?? '',
    };

    this.userApiService
      .changePassword(this.selectedUser.id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage = 'Password changed successfully.';
          this.isSubmitting = false;
          this.closeModals();
          this.loadUsers();
        },
        error: (error) => {
          this.errorMessage = this.extractErrorMessage(error, 'Unable to change the password.');
          this.isSubmitting = false;
        },
      });
  }

  deleteUser(user: UserResponseDto): void {
    const confirmed = window.confirm(`Delete user "${user.fullName}"?`);

    if (!confirmed) {
      return;
    }

    this.resetAlerts();
    this.isSubmitting = true;

    this.userApiService
      .deleteUser(user.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage = 'User deleted successfully.';
          this.isSubmitting = false;
          this.loadUsers();
        },
        error: (error) => {
          this.errorMessage = this.extractErrorMessage(error, 'Unable to delete the user.');
          this.isSubmitting = false;
        },
      });
  }

  private matchPasswordsValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const newPassword = control.get('newPassword')?.value;
      const confirmPassword = control.get('confirmPassword')?.value;

      if (!newPassword || !confirmPassword) {
        return null;
      }

      return newPassword === confirmPassword ? null : { passwordMismatch: true };
    };
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse) || !error.error) {
      return fallback;
    }

    if (typeof error.error.message === 'string' && error.error.message.trim()) {
      return error.error.message;
    }

    if (error.error.fields && typeof error.error.fields === 'object') {
      const messages = Object.values(error.error.fields).filter((value): value is string => typeof value === 'string');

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
