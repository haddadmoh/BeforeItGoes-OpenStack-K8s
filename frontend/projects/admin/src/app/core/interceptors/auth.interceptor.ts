import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();
  const sessionId = authService.getSessionId();
  console.log('token', token);
console.log('sessionId', sessionId);
console.log('url', req.url);

  const request = token && sessionId
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
          'X-Session-Id': sessionId,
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
        void router.navigate(['/sign-in'], {
          queryParams: { reason: error.status === 423 ? 'blocked' : 'expired' },
        });
      }

      return throwError(() => error);
    }),
  );
};
