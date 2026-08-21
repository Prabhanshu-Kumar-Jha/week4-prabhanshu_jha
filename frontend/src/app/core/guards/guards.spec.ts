import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';

import { AuthSession } from '../../models/auth.model';
import { UserRole } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';
import { dashboardRouteFor } from '../constants/app.constants';
import { authGuard, guestGuard } from './auth.guard';
import { roleGuard } from './role.guard';

class AuthStub {
  session: AuthSession | null = null;

  getSession(): AuthSession | null {
    return this.session;
  }
}

function sessionFor(role: UserRole): AuthSession {
  return {
    token: 'a.b.c',
    userId: 1,
    role,
    expiresAt: Date.now() + 3_600_000,
    user: {
      id: 1,
      name: 'Test User',
      username: 'test',
      email: 'test@deloitte.local',
      profileImage: null,
      role,
    },
  };
}

function routeWith(roles: readonly UserRole[]): ActivatedRouteSnapshot {
  return { data: { roles } } as unknown as ActivatedRouteSnapshot;
}

const emptyRoute = {} as ActivatedRouteSnapshot;

function stateFor(url: string): RouterStateSnapshot {
  return { url } as RouterStateSnapshot;
}

describe('route guards', () => {
  let auth: AuthStub;

  beforeEach(() => {
    auth = new AuthStub();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
  });

  describe('authGuard', () => {
    it('allows a signed-in user through', () => {
      auth.session = sessionFor('ASSIGNEE');
      const result = TestBed.runInInjectionContext(() =>
        authGuard(emptyRoute, stateFor('/assignee/dashboard')),
      );
      expect(result).toBe(true);
    });

    it('redirects an anonymous visitor to login and remembers the target', () => {
      const result = TestBed.runInInjectionContext(() =>
        authGuard(emptyRoute, stateFor('/owner/issues/5')),
      );
      expect(result).toBeInstanceOf(UrlTree);
      expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe(
        '/login?redirectTo=%2Fowner%2Fissues%2F5',
      );
    });
  });

  describe('guestGuard', () => {
    it('lets an anonymous visitor open the login page', () => {
      const result = TestBed.runInInjectionContext(() =>
        guestGuard(emptyRoute, stateFor('/login')),
      );
      expect(result).toBe(true);
    });

    it('sends a signed-in project owner to the owner dashboard', () => {
      auth.session = sessionFor('PROJECT_OWNER');
      const result = TestBed.runInInjectionContext(() =>
        guestGuard(emptyRoute, stateFor('/login')),
      );
      expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/owner/dashboard');
    });

    it('sends a signed-in assignee to the assignee dashboard', () => {
      auth.session = sessionFor('ASSIGNEE');
      const result = TestBed.runInInjectionContext(() =>
        guestGuard(emptyRoute, stateFor('/login')),
      );
      expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/assignee/dashboard');
    });
  });

  describe('roleGuard', () => {
    it('allows a role listed in the route data', () => {
      auth.session = sessionFor('PROJECT_OWNER');
      const result = TestBed.runInInjectionContext(() =>
        roleGuard(routeWith(['PROJECT_OWNER']), stateFor('/owner/dashboard')),
      );
      expect(result).toBe(true);
    });

    it('blocks an assignee from an owner-only route', () => {
      auth.session = sessionFor('ASSIGNEE');
      const result = TestBed.runInInjectionContext(() =>
        roleGuard(routeWith(['PROJECT_OWNER']), stateFor('/owner/dashboard')),
      );
      expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/unauthorized');
    });

    it('blocks a project owner from an assignee-only route', () => {
      auth.session = sessionFor('PROJECT_OWNER');
      const result = TestBed.runInInjectionContext(() =>
        roleGuard(routeWith(['ASSIGNEE']), stateFor('/assignee/dashboard')),
      );
      expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/unauthorized');
    });

    it('sends an unauthenticated caller to login rather than to unauthorized', () => {
      const result = TestBed.runInInjectionContext(() =>
        roleGuard(routeWith(['ASSIGNEE']), stateFor('/assignee/dashboard')),
      );
      expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login');
    });

    it('allows any signed-in role when the route lists none', () => {
      auth.session = sessionFor('ASSIGNEE');
      const result = TestBed.runInInjectionContext(() =>
        roleGuard(emptyRoute, stateFor('/unauthorized')),
      );
      expect(result).toBe(true);
    });
  });
});

describe('dashboardRouteFor', () => {
  it('routes a project owner to the owner dashboard', () => {
    expect(dashboardRouteFor('PROJECT_OWNER')).toBe('/owner/dashboard');
  });

  it('routes an assignee to the assignee dashboard', () => {
    expect(dashboardRouteFor('ASSIGNEE')).toBe('/assignee/dashboard');
  });

  it('falls back to the assignee dashboard for an unknown role', () => {
    expect(dashboardRouteFor(null)).toBe('/assignee/dashboard');
  });
});
