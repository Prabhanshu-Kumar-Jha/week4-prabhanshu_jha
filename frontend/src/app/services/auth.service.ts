import { HttpClient } from '@angular/common/http';
import { Injectable, computed, signal } from '@angular/core';
import { Observable, map, switchMap, tap } from 'rxjs';

import { environment } from '../../environments/environment';
import { AuthSession, JwtPayload, LoginRequest, LoginResponse } from '../models/auth.model';
import { SignupRequest, UserResponse, UserRole } from '../models/user.model';

const SESSION_KEY = 'its.session';

/**
 * Owns the browser side of authentication: the token, the resolved profile and
 * the role used for navigation. The gateway remains the security authority —
 * nothing here is a substitute for its checks.
 *
 * The session lives in `sessionStorage`, so closing the tab signs the user out
 * while a refresh keeps them where they were.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly baseUrl = `${environment.apiUrl}/users`;
  private readonly sessionSignal = signal<AuthSession | null>(readStoredSession());

  /** Current session, or `null` when signed out. Reactive for templates. */
  readonly session = this.sessionSignal.asReadonly();
  readonly currentUser = computed<UserResponse | null>(() => this.sessionSignal()?.user ?? null);
  readonly role = computed<UserRole | null>(() => this.sessionSignal()?.role ?? null);
  readonly isAuthenticated = computed<boolean>(() => this.sessionSignal() !== null);

  constructor(private readonly http: HttpClient) {}

  /**
   * Registers a user. Public endpoint: the interceptor deliberately keeps the
   * Authorization header off this call.
   */
  signup(request: SignupRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(this.baseUrl, request);
  }

  /**
   * Authenticates, then completes the session with the profile the login
   * response does not carry (`LoginResponse` holds only token, id and role).
   */
  login(credentials: LoginRequest): Observable<AuthSession> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, credentials).pipe(
      tap((response) => this.storePartial(response)),
      switchMap((response) =>
        this.http
          .get<UserResponse>(`${this.baseUrl}/${response.userId}`)
          .pipe(map((user) => this.complete(response, user))),
      ),
    );
  }

  /** Clears every trace of the session for this tab. */
  logout(): void {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Storage can be unavailable in hardened browser profiles; the in-memory
      // signal below is still cleared, which is what the guards read.
    }
    this.sessionSignal.set(null);
  }

  getToken(): string | null {
    const session = this.sessionSignal();
    if (!session) {
      return null;
    }
    if (this.isExpired(session)) {
      this.logout();
      return null;
    }
    return session.token;
  }

  getSession(): AuthSession | null {
    const session = this.sessionSignal();
    if (session && this.isExpired(session)) {
      this.logout();
      return null;
    }
    return session;
  }

  getCurrentUser(): UserResponse | null {
    return this.getSession()?.user ?? null;
  }

  getUserId(): number | null {
    return this.getSession()?.userId ?? null;
  }

  hasRole(...roles: readonly UserRole[]): boolean {
    const role = this.getSession()?.role;
    return role !== undefined && roles.includes(role);
  }

  /** Refreshes the cached profile after the user edits it elsewhere. */
  refreshProfile(): Observable<UserResponse> {
    const session = this.getSession();
    if (!session) {
      throw new Error('No active session');
    }
    return this.http
      .get<UserResponse>(`${this.baseUrl}/${session.userId}`)
      .pipe(tap((user) => this.persist({ ...session, user })));
  }

  private isExpired(session: AuthSession): boolean {
    return session.expiresAt > 0 && session.expiresAt <= Date.now();
  }

  /**
   * Stores the token before the profile lookup so the interceptor can attach it
   * to that very request.
   */
  private storePartial(response: LoginResponse): void {
    const placeholder: UserResponse = {
      id: response.userId,
      name: '',
      username: '',
      email: '',
      profileImage: null,
      role: response.role,
    };
    this.persist(buildSession(response, placeholder));
  }

  private complete(response: LoginResponse, user: UserResponse): AuthSession {
    const session = buildSession(response, user);
    this.persist(session);
    return session;
  }

  private persist(session: AuthSession): void {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {
      // Non-fatal: the app still works for the lifetime of this page load.
    }
    this.sessionSignal.set(session);
  }
}

function buildSession(response: LoginResponse, user: UserResponse): AuthSession {
  return {
    token: response.token,
    userId: response.userId,
    // Trust the token's own claim over the response body for the role.
    role: decodeJwt(response.token)?.role ?? response.role,
    expiresAt: expiryOf(response.token),
    user,
  };
}

/** Milliseconds since epoch for the token's `exp`, or 0 when it cannot be read. */
function expiryOf(token: string): number {
  const exp = decodeJwt(token)?.exp;
  return typeof exp === 'number' ? exp * 1000 : 0;
}

/**
 * Reads the unverified payload of a JWT. Used only to know when to stop sending
 * a token the gateway would reject anyway — never as a trust decision.
 */
export function decodeJwt(token: string): JwtPayload | null {
  const segments = token.split('.');
  if (segments.length !== 3) {
    return null;
  }
  try {
    const normalised = segments[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalised.padEnd(normalised.length + ((4 - (normalised.length % 4)) % 4), '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const json: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof json !== 'object' || json === null) {
      return null;
    }
    return json as JwtPayload;
  } catch {
    return null;
  }
}

/** Reads and validates the persisted session, discarding anything malformed or stale. */
function readStoredSession(): AuthSession | null {
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
  if (!raw) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isSession(parsed)) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    if (parsed.expiresAt > 0 && parsed.expiresAt <= Date.now()) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function isSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Partial<AuthSession>;
  return (
    typeof candidate.token === 'string' &&
    candidate.token.length > 0 &&
    typeof candidate.userId === 'number' &&
    (candidate.role === 'PROJECT_OWNER' || candidate.role === 'ASSIGNEE') &&
    typeof candidate.expiresAt === 'number' &&
    typeof candidate.user === 'object' &&
    candidate.user !== null
  );
}
