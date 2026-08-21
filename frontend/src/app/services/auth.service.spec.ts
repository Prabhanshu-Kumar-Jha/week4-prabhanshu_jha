import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthSession } from '../models/auth.model';
import { UserResponse, UserRole } from '../models/user.model';
import { AuthService, decodeJwt } from './auth.service';

const SESSION_KEY = 'its.session';

/** Builds an unsigned token whose payload matches what `JwtService` issues. */
function token(role: UserRole, expiresInSeconds: number, userId = 7): string {
  const payload = {
    sub: 'owner@deloitte.local',
    userId,
    role,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
  };
  const encode = (value: object): string =>
    btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${encode({ alg: 'HS256' })}.${encode(payload)}.signature`;
}

const profile: UserResponse = {
  id: 7,
  name: 'Priya Owner',
  username: 'priya',
  email: 'owner@deloitte.local',
  profileImage: null,
  role: 'PROJECT_OWNER',
};

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  it('starts signed out', () => {
    expect(service.isAuthenticated()).toBe(false);
    expect(service.getToken()).toBeNull();
  });

  it('stores the session after a successful login and profile lookup', () => {
    const jwt = token('PROJECT_OWNER', 3600);
    let session: AuthSession | undefined;

    service.login({ email: 'owner@deloitte.local', password: 'secret123' }).subscribe((result) => {
      session = result;
    });

    const loginRequest = http.expectOne('/api/users/login');
    expect(loginRequest.request.method).toBe('POST');
    loginRequest.flush({ token: jwt, tokenType: 'Bearer', userId: 7, role: 'PROJECT_OWNER' });

    // The profile call must already carry the token stored a moment earlier.
    const profileRequest = http.expectOne('/api/users/7');
    expect(profileRequest.request.method).toBe('GET');
    profileRequest.flush(profile);

    expect(session?.user.name).toBe('Priya Owner');
    expect(service.isAuthenticated()).toBe(true);
    expect(service.getToken()).toBe(jwt);
    expect(service.hasRole('PROJECT_OWNER')).toBe(true);
    expect(service.hasRole('ASSIGNEE')).toBe(false);
    expect(sessionStorage.getItem(SESSION_KEY)).not.toBeNull();
  });

  it('reports the API error and stays signed out when login fails', () => {
    let status: number | undefined;

    service.login({ email: 'nobody@example.com', password: 'wrong-password' }).subscribe({
      error: (error: { status: number }) => {
        status = error.status;
      },
    });

    http
      .expectOne('/api/users/login')
      .flush(
        { status: 400, message: 'Invalid credentials' },
        { status: 400, statusText: 'Bad Request' },
      );

    expect(status).toBe(400);
    expect(service.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('clears storage and state on logout', () => {
    seedSession(token('ASSIGNEE', 3600));
    const fresh = freshService();
    expect(fresh.isAuthenticated()).toBe(true);

    fresh.logout();

    expect(fresh.isAuthenticated()).toBe(false);
    expect(fresh.getSession()).toBeNull();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('discards a stored session whose token has already expired', () => {
    seedSession(token('PROJECT_OWNER', -60), Date.now() - 60_000);

    const restored = freshService();

    expect(restored.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('discards malformed stored session data', () => {
    sessionStorage.setItem(SESSION_KEY, '{ not json');
    expect(freshService().isAuthenticated()).toBe(false);

    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: 'abc' }));
    expect(freshService().isAuthenticated()).toBe(false);
  });

  it('restores a valid session across a page refresh', () => {
    seedSession(token('ASSIGNEE', 3600));

    const restored = freshService();

    expect(restored.isAuthenticated()).toBe(true);
    expect(restored.role()).toBe('ASSIGNEE');
    expect(restored.getUserId()).toBe(7);
  });
});

describe('decodeJwt', () => {
  it('reads the payload claims', () => {
    expect(decodeJwt(token('ASSIGNEE', 3600, 42))?.userId).toBe(42);
  });

  it('returns null for a value that is not a JWT', () => {
    expect(decodeJwt('not-a-token')).toBeNull();
  });
});

function seedSession(jwt: string, expiresAt = Date.now() + 3_600_000): void {
  const payload = decodeJwt(jwt);
  const session: AuthSession = {
    token: jwt,
    userId: payload?.userId ?? 7,
    role: payload?.role ?? 'ASSIGNEE',
    expiresAt,
    user: { ...profile, role: payload?.role ?? 'ASSIGNEE' },
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

/** A service instance that reads sessionStorage as it is right now. */
function freshService(): AuthService {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  return TestBed.inject(AuthService);
}
