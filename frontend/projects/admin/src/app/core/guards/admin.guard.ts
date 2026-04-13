import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

import { AuthService } from '../services/auth.service';

export const adminGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.canAccessAdmin()) {
    return true;
  }

  if (!authService.getToken()) {
    return router.createUrlTree(['/sign-in'], {
      queryParams: { redirectTo: state.url },
    });
  }

  return authService.validateSession().pipe(
    map((canAccessAdmin) =>
      canAccessAdmin
        ? true
        : router.createUrlTree(['/sign-in'], {
            queryParams: { redirectTo: state.url },
          }),
    ),
  );
};
