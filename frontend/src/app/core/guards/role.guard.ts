import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';

import { UserRole } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';
import { ROUTES } from '../constants/app.constants';

/** Route `data` contract read by {@link roleGuard}. */
export interface RoleRouteData {
  roles: readonly UserRole[];
}

function allowedRoles(data: unknown): readonly UserRole[] {
  if (typeof data !== 'object' || data === null) {
    return [];
  }
  const roles = (data as Partial<RoleRouteData>).roles;
  return Array.isArray(roles) ? roles : [];
}

/**
 * Blocks a signed-in user from opening a route meant for the other role, e.g. an
 * assignee typing `/owner/dashboard`. Attach `data: { roles: [...] }` to the route.
 */
export const roleGuard: CanActivateFn = (route): boolean | UrlTree => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const session = auth.getSession();
  if (session === null) {
    return router.createUrlTree([ROUTES.login]);
  }

  const roles = allowedRoles(route.data);
  if (roles.length === 0 || roles.includes(session.role)) {
    return true;
  }
  return router.createUrlTree([ROUTES.unauthorized]);
};
