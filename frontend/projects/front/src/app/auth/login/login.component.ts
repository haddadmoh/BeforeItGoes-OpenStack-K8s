import { Component, ChangeDetectorRef, AfterViewInit } from '@angular/core';
import { CommonModule }                   from '@angular/common';
import { RouterModule }                   from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatFormFieldModule }             from '@angular/material/form-field';
import { MatInputModule }                 from '@angular/material/input';
import { MatButtonModule }                from '@angular/material/button';
import { MatIconModule }                  from '@angular/material/icon';
import { MatProgressSpinnerModule }       from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService }                    from '../services/auth.service';
import { NotificationService }            from '../../pages/marketPlace/notifications/services/notification.service';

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
  styleUrls:   ['./login.component.scss'],
})
export class LoginComponent implements AfterViewInit {

  loginForm:    FormGroup;
  isLoading     = false;
  hidePassword  = true;

  constructor(
    private fb:                  FormBuilder,
    private authService:         AuthService,
    private notificationService: NotificationService,
    private snackBar:            MatSnackBar,
    private cdr:                 ChangeDetectorRef,
  ) {
    this.loginForm = this.fb.group({
      email:    ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  get emailCtrl()    { return this.loginForm.get('email')!; }
  get passwordCtrl() { return this.loginForm.get('password')!; }

  // ✅ Fix NG0100
  ngAfterViewInit(): void {
    this.cdr.detectChanges();
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;

    this.authService.signIn(this.loginForm.value).subscribe({
      next: () => {
        this.isLoading = false;

        this.snackBar.open('✅ Welcome back!', 'Close', {
          duration: 3000,
          panelClass: ['snack-success'],
          horizontalPosition: 'right',
          verticalPosition: 'bottom',
        });

        // ✅ Connecter le WebSocket AVANT la redirection
        this.notificationService.connect();

        // ✅ Attendre 800ms que le WebSocket soit établi
        // puis rediriger — évite que la notification arrive
        // avant que l'abonnement soit actif
        setTimeout(() => {
          this.authService.redirectAfterLogin();
        }, 800);
      },
      error: err => {
        this.isLoading = false;
        const msg = err?.error?.message ?? '❌ Invalid email or password.';
        this.snackBar.open(msg, 'Close', {
          duration: 5000,
          panelClass: ['snack-error'],
          horizontalPosition: 'right',
          verticalPosition: 'bottom',
        });
      },
    });
  }
}