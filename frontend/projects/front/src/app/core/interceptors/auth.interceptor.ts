import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();

  // Don't add auth header to external API calls
 const isExternal = req.url.startsWith('http') && 
                   !req.url.includes('localhost') && 
                   !req.url.includes('192.168.1.2');


  const request = token && !isExternal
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
        void router.navigate(['/sign-in'], {
          queryParams: {
            reason: error.status === 423 ? 'blocked' : 'expired',
          },
        });
      }

      return throwError(() => error);
    }),
  );
};
