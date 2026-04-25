import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject }  from '@angular/core';
import { Router }  from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401) {
        // 401 on /signin or /signup means wrong credentials, not an expired token —
        // do not clear the session or redirect so the form can display the error.
        const isAuthCall = req.url.includes('/api/auth/signin') || req.url.includes('/api/auth/signup');
        if (!isAuthCall) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          router.navigate(['/login']);
        }
      }
      return throwError(() => err);
    })
  );
};
