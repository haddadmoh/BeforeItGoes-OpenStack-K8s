import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

import { AuthService } from 'src/app/core/services/auth.service';

export const vendorGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.validateSession().pipe(
    map((isValid) => {
      if (!isValid) {
        return router.createUrlTree(['/sign-in'], {
          queryParams: { redirectTo: state.url, reason: 'auth' },
        });
      }

      return authService.currentRole() === 'VENDOR'
        ? true
        : router.createUrlTree(['/offers'], { queryParams: { reason: 'role' } });
    }),
  );
};
