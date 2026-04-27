import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();

  console.log('ADMIN TOKEN:', token);

  const request = token
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      })
    : req;

  return next(request).pipe(
    catchError((error: unknown) => {
      const shouldForceLogout =
        error instanceof HttpErrorResponse &&
        token &&
        (error.status === 423 || (error.status === 401 && request.url.includes('/api/users/me')));

      if (shouldForceLogout) {
        authService.forceLogout();
        void router.navigate(['/sign-in'], {
          queryParams: { reason: error.status === 423 ? 'blocked' : 'expired' },
        });
      }

      return throwError(() => error);
    }),
  );
};
