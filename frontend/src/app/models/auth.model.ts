import { UserResponse, UserRole } from './user.model';

/**
 * Mirrors user-service authentication DTOs.
 * Source of truth: user-service/src/main/java/com/deloitte/dto/LoginRequest.java
 *                  user-service/src/main/java/com/deloitte/dto/LoginResponse.java
 */

/** `com.deloitte.dto.LoginRequest` — the backend authenticates by e-mail, not username. */
export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * `com.deloitte.dto.LoginResponse`.
 * Note that it carries no profile data, so the session is completed with a
 * follow-up `GET /api/users/{userId}` call.
 */
export interface LoginResponse {
  token: string;
  tokenType: string;
  userId: number;
  role: UserRole;
}

/** The claims `JwtService.issue(...)` puts into the token. */
export interface JwtPayload {
  sub: string;
  userId: number;
  role: UserRole;
  iat: number;
  /** Seconds since epoch; the backend issues 24 hour tokens. */
  exp: number;
}

/** Everything the browser keeps about the signed-in user for the current tab. */
export interface AuthSession {
  token: string;
  userId: number;
  role: UserRole;
  /** Milliseconds since epoch, derived from the token's `exp` claim. */
  expiresAt: number;
  user: UserResponse;
}
