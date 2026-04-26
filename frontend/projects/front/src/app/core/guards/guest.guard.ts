import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map, of } from 'rxjs';

import { AuthService } from 'src/app/core/services/auth.service';

export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.getToken()) {
    return of(true);
  }

  return authService.validateSession().pipe(
    map((isValid) => (isValid ? router.createUrlTree(['/profile']) : true)),
  );
};
