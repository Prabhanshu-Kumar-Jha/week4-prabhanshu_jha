import { HttpErrorResponse } from '@angular/common/http';

import { isForbidden, isNotFound, toUserMessage } from './error.util';

function httpError(status: number, body: unknown): HttpErrorResponse {
  return new HttpErrorResponse({ status, error: body, url: '/api/issues/1' });
}

describe('toUserMessage', () => {
  it('explains a network failure rather than showing status 0', () => {
    expect(toUserMessage(httpError(0, null))).toContain('Cannot reach the server');
  });

  it('prefers the backend message on 400', () => {
    const message = toUserMessage(
      httpError(400, { status: 400, message: 'endDate must not precede startDate' }),
    );
    expect(message).toBe('endDate must not precede startDate');
  });

  it('falls back to generic wording when the body has no message', () => {
    expect(toUserMessage(httpError(400, {}))).toBe(
      'The details supplied were rejected as invalid.',
    );
  });

  it('surfaces the gateway 403 body', () => {
    expect(
      toUserMessage(httpError(403, { status: 403, message: 'Project owner role required' })),
    ).toBe('Project owner role required');
  });

  it('uses fixed wording for 500 so internal detail is not leaked', () => {
    expect(toUserMessage(httpError(500, { message: 'NullPointerException at line 42' }))).toBe(
      'The server failed while handling the request. Please try again.',
    );
  });

  it('points at Eureka for a 503 from the gateway', () => {
    expect(toUserMessage(httpError(503, null))).toContain('backend service is unavailable');
  });

  it('uses the supplied fallback for unmapped statuses', () => {
    expect(toUserMessage(httpError(418, null), 'Custom fallback.')).toBe('Custom fallback.');
  });

  it('handles non-HTTP errors', () => {
    expect(toUserMessage(new Error('Boom'))).toBe('Boom');
  });
});

describe('status helpers', () => {
  it('detects 403', () => {
    expect(isForbidden(httpError(403, null))).toBe(true);
    expect(isForbidden(httpError(404, null))).toBe(false);
  });

  it('detects 404', () => {
    expect(isNotFound(httpError(404, null))).toBe(true);
    expect(isNotFound(new Error('nope'))).toBe(false);
  });
});
