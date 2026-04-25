import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();
  const sessionId = authService.getSessionId();

  const isInternalApiRequest =
    req.url.startsWith(environment.apiBaseUrl) ||
    req.url.startsWith(environment.aiApiBaseUrl);

  const isExternalRequest =
    req.url.startsWith('http') && !isInternalApiRequest;

  const request =
    token && sessionId && isInternalApiRequest && !isExternalRequest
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
        isInternalApiRequest &&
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