import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { authInterceptor } from './auth.interceptor';

const TOKEN = 'header.payload.signature';

class AuthStub {
  token: string | null = TOKEN;
  loggedOut = false;

  getToken(): string | null {
    return this.token;
  }

  logout(): void {
    this.loggedOut = true;
    this.token = null;
  }
}

class RouterStub {
  readonly url = '/owner/dashboard';
  lastCommands: unknown[] | null = null;

  navigate(commands: unknown[]): Promise<boolean> {
    this.lastCommands = commands;
    return Promise.resolve(true);
  }
}

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let auth: AuthStub;
  let router: RouterStub;

  beforeEach(() => {
    auth = new AuthStub();
    router = new RouterStub();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router },
      ],
    });

    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controller.verify());

  it('attaches the bearer token to protected requests', () => {
    http.get('/api/issues').subscribe();

    const request = controller.expectOne('/api/issues');
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    request.flush([]);
  });

  it('does not send a token to the public login endpoint', () => {
    http.post('/api/users/login', { email: 'a@b.c', password: 'secret123' }).subscribe();

    const request = controller.expectOne('/api/users/login');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({ token: TOKEN, tokenType: 'Bearer', userId: 1, role: 'ASSIGNEE' });
  });

  it('does not send a token to the public signup endpoint', () => {
    http.post('/api/users', {}).subscribe();

    const request = controller.expectOne('/api/users');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({}, { status: 201, statusText: 'Created' });
  });

  it('still sends a token when listing users, which is a protected GET on the same path', () => {
    http.get('/api/users').subscribe();

    const request = controller.expectOne('/api/users');
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    request.flush([]);
  });

  it('omits the header entirely when there is no session', () => {
    auth.token = null;
    http.get('/api/issues').subscribe();

    const request = controller.expectOne('/api/issues');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush([]);
  });

  it('signs the user out and returns to login on a 401', () => {
    http.get('/api/issues').subscribe({ error: () => undefined });

    controller
      .expectOne('/api/issues')
      .flush({ message: 'Invalid or expired token' }, { status: 401, statusText: 'Unauthorized' });

    expect(auth.loggedOut).toBe(true);
    expect(router.lastCommands).toEqual(['/login']);
  });

  it('leaves the session alone on a 403, which is a permission problem not an expiry', () => {
    http.post('/api/projects', {}).subscribe({ error: () => undefined });

    controller
      .expectOne('/api/projects')
      .flush({ message: 'Project owner role required' }, { status: 403, statusText: 'Forbidden' });

    expect(auth.loggedOut).toBe(false);
  });
});
