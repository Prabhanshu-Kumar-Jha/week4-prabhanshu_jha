import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { ROUTES } from '../constants/app.constants';

/** Endpoints the gateway serves without a token; sending one is pointless there. */
function isPublicRequest(url: string, method: string): boolean {
  if (method !== 'POST') {
    return false;
  }
  const path = url.split('?')[0].replace(/\/+$/, '');
  return path.endsWith('/users') || path.endsWith('/users/login');
}

/**
 * Attaches the bearer token to protected calls and turns a rejected token into
 * a clean sign-out, so an expired session cannot leave the UI half-usable.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const token = isPublicRequest(request.url, request.method) ? null : auth.getToken();
  const authorised = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authorised).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && token !== null) {
        auth.logout();
        void router.navigate([ROUTES.login], {
          queryParams: { reason: 'expired', redirectTo: router.url },
        });
      }
      return throwError(() => error);
    }),
  );
};
