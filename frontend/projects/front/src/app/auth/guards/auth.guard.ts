import { inject }       from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService }  from '../services/auth.service';

// ── Guard général — utilisateur connecté ────────────────
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router      = inject(Router);

  if (authService.isLoggedIn()) {
    return true;
  }

  router.navigate(['/login']);
  return false;
};

// ── Guard VENDOR uniquement ──────────────────────────────
export const vendorGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router      = inject(Router);

  if (authService.isLoggedIn() && authService.isVendor()) {
    return true;
  }

  if (authService.isLoggedIn()) {
    router.navigate(['/home']); // connecté mais pas VENDOR
  } else {
    router.navigate(['/login']);
  }

  return false;
};

// ── Guard CLIENT uniquement ──────────────────────────────
export const clientGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router      = inject(Router);

  if (authService.isLoggedIn() && authService.isClient()) {
    return true;
  }

  if (authService.isLoggedIn()) {
    router.navigate(['/offers']); // connecté mais pas CLIENT
  } else {
    router.navigate(['/login']);
  }

  return false;
};

// ── Guard page Login — redirige si déjà connecté ────────
export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);

  if (!authService.isLoggedIn()) {
    return true;
  }

  // Déjà connecté → rediriger selon le rôle
  authService.redirectAfterLogin();
  return false;
};