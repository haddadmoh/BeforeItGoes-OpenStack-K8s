import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import { AuthService } from 'src/app/core/services/auth.service';
import { NotificationService } from '../../pages/marketPlace/notifications/services/notification.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit {

  readonly loginForm: FormGroup;
  isLoading = false;
  hidePassword = true;
  bannerMessage: string | null = null;
  bannerType: 'info' | 'warn' = 'info';

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly notificationService: NotificationService,
    private readonly snackBar: MatSnackBar,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
  ) {
    this.loginForm = this.fb.group({
      email:    ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  ngOnInit(): void {
    const reason = this.route.snapshot.queryParamMap.get('reason');
    if (reason === 'expired') {
      this.bannerMessage = 'Your session has expired. Please sign in again.';
      this.bannerType = 'warn';
    } else if (reason === 'blocked') {
      this.bannerMessage = 'Your account has been blocked. Please contact an administrator.';
      this.bannerType = 'warn';
    } else if (reason === 'pending-verification') {
      this.bannerMessage = this.route.snapshot.queryParamMap.get('message')
        ?? 'Account created. Please check your email to confirm your account.';
      this.bannerType = 'info';
    }
  }

  get emailCtrl()    { return this.loginForm.get('email')!; }
  get passwordCtrl() { return this.loginForm.get('password')!; }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.bannerMessage = null;

    this.authService.signIn({
      email:    this.emailCtrl.value as string,
      password: this.passwordCtrl.value as string,
    }).pipe(
      finalize(() => { this.isLoading = false; }),
    ).subscribe({
      next: () => {
        this.notificationService.connect();
        void this.router.navigate(['/marketPlace']);
      },
      error: (err: unknown) => {
        const msg = this.extractMessage(err);
        this.snackBar.open(msg, 'Close', {
          duration: 6000,
          panelClass: [this.isPendingVerification(err) ? 'snack-info' : 'snack-error'],
          horizontalPosition: 'right',
          verticalPosition: 'bottom',
        });
      },
    });
  }

  private isPendingVerification(err: unknown): boolean {
    return err instanceof HttpErrorResponse && err.status === 403;
  }

  private extractMessage(err: unknown): string {
    if (err instanceof HttpErrorResponse && err.error?.message) {
      return err.error.message as string;
    }
    return '❌ Invalid email or password.';
  }
}
