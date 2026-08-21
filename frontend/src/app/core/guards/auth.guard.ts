import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { ROUTES } from '../constants/app.constants';

/**
 * Keeps signed-out (or expired) visitors out of the application shell and
 * remembers where they were heading. Navigation convenience only — the gateway
 * is what actually protects the data.
 */
export const authGuard: CanActivateFn = (_route, state): boolean | UrlTree => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.getSession() !== null) {
    return true;
  }
  return router.createUrlTree([ROUTES.login], { queryParams: { redirectTo: state.url } });
};

/** Mirror of {@link authGuard} for `/login` and `/signup`. */
export const guestGuard: CanActivateFn = (): boolean | UrlTree => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const session = auth.getSession();
  if (session === null) {
    return true;
  }
  return router.parseUrl(
    session.role === 'PROJECT_OWNER' ? ROUTES.ownerDashboard : ROUTES.assigneeDashboard,
  );
};
