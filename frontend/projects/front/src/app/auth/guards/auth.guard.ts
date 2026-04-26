import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from 'src/app/core/services/auth.service';

// ── Guard général — utilisateur connecté ────────────────
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    return true;
  }

  router.navigate(['/login']);
  return false;
};

// ── Guard VENDOR uniquement ──────────────────────────────
export const vendorGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn() && authService.isVendor()) {
    return true;
  }

  if (authService.isLoggedIn()) {
    router.navigate(['/home']);
  } else {
    router.navigate(['/login']);
  }

  return false;
};

// ── Guard CLIENT uniquement ──────────────────────────────
export const clientGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn() && authService.isClient()) {
    return true;
  }

  if (authService.isLoggedIn()) {
    router.navigate(['/offers']);
  } else {
    router.navigate(['/login']);
  }

  return false;
};

// ── Guard page Login — redirige si déjà connecté ────────
export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isLoggedIn()) {
    return true;
  }

  // ✅ Remplacement propre de redirectAfterLogin
  if (authService.isVendor()) {
    router.navigate(['/vendor/dashboard']);
  } else {
    router.navigate(['/']);
  }

  return false;
};