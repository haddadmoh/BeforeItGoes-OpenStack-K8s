import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from 'src/app/core/services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();

  const request = token
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      })
    : req;

  return next(request).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        token &&
        (error.status === 401 || error.status === 403 || error.status === 423)
      ) {
        authService.forceLogout();
        void router.navigate(['/login'], {
          queryParams: {
            reason: error.status === 423 ? 'blocked' : 'expired',
          },
        });
      }

      return throwError(() => error);
    }),
  );
};
