import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { UserResponseDto } from '../../core/models/user.model';
import { UserApiService } from '../../core/services/user-api.service';

@Component({
  selector: 'app-users',
  imports: [CommonModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly userApiService = inject(UserApiService);

  users: UserResponseDto[] = [];
  isLoading = true;
  errorMessage = '';

  ngOnInit(): void {
    this.userApiService
      .getUsers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (users) => {
          this.users = users;
          this.isLoading = false;
        },
        error: () => {
          this.errorMessage = 'Unable to load users from the backend.';
          this.isLoading = false;
        },
      });
  }
}
