import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

import { UserRole } from '../models/auth.model';
import { AuthService } from '../services/auth.service';

export const roleGuard = (allowedRoles: UserRole[]): CanActivateFn => (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.validateSession().pipe(
    map((isValid) => {
      if (!isValid) {
        return router.createUrlTree(['/sign-in'], {
          queryParams: { redirectTo: state.url, reason: 'auth' },
        });
      }

      return allowedRoles.includes(authService.currentRole() as UserRole)
        ? true
        : router.createUrlTree(['/profile']);
    }),
  );
};
