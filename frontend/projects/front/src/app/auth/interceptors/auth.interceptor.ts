import { HttpInterceptorFn } from '@angular/common/http';
import { inject }            from '@angular/core';
import { AuthService }       from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const isAuthCall  = req.url.includes('/api/auth/signin') || req.url.includes('/api/auth/signup');
  const token       = isAuthCall ? null : authService.getToken();

  // Ajouter le token JWT dans le header Authorization si disponible
  if (token) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(req);
};
