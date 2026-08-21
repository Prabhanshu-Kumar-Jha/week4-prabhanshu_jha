import { HttpErrorResponse } from '@angular/common/http';

/**
 * Shape produced by every backend `GlobalExceptionHandler` and by the gateway's
 * own rejection body. Fields differ slightly per service, so all are optional.
 */
interface ApiErrorBody {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return typeof value === 'object' && value !== null;
}

/** Pulls the backend's own message out of an error response, if it sent one. */
function backendMessage(error: HttpErrorResponse): string | null {
  const body: unknown = error.error;
  if (typeof body === 'string' && body.trim().length > 0) {
    return body.trim();
  }
  if (isApiErrorBody(body) && typeof body.message === 'string' && body.message.trim().length > 0) {
    return body.message.trim();
  }
  return null;
}

/**
 * Converts an HTTP failure into a sentence that can be shown to a user, while
 * leaving the original `HttpErrorResponse` untouched for debugging.
 *
 * @param error    the failure caught from an HttpClient call
 * @param fallback context-specific wording used when the status has no better message
 */
export function toUserMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error && error.message ? error.message : fallback;
  }

  const fromBackend = backendMessage(error);

  switch (error.status) {
    case 0:
      return 'Cannot reach the server. Check that the API gateway on port 8085 is running.';
    case 400:
      return fromBackend ?? 'The details supplied were rejected as invalid.';
    case 401:
      return fromBackend ?? 'Your session is no longer valid. Please sign in again.';
    case 403:
      return fromBackend ?? 'You are not allowed to perform this action.';
    case 404:
      return fromBackend ?? 'The requested record no longer exists.';
    case 409:
      return fromBackend ?? 'That record already exists.';
    case 500:
      return 'The server failed while handling the request. Please try again.';
    case 502:
    case 503:
    case 504:
      return 'A backend service is unavailable. Check that all microservices are registered with Eureka.';
    default:
      return fromBackend ?? fallback;
  }
}

/** True when the failure means the caller lacks permission rather than being unauthenticated. */
export function isForbidden(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 403;
}

/** True when the record referenced by the request does not exist. */
export function isNotFound(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 404;
}
