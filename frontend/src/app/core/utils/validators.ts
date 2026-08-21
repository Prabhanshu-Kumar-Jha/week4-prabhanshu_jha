import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Rejects values that are empty once trimmed, so " " cannot pass `required`. */
export function trimmedRequired(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  if (typeof value !== 'string') {
    return value === null || value === undefined ? { required: true } : null;
  }
  return value.trim().length > 0 ? null : { required: true };
}

/**
 * Group validator: fails when `endControl` holds a date earlier than
 * `startControl`. Mirrors `ProjectServiceImpl.validate`, which answers 400 with
 * "endDate must not precede startDate".
 */
export function dateRangeValidator(startControl: string, endControl: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const start = group.get(startControl)?.value;
    const end = group.get(endControl)?.value;
    if (typeof start !== 'string' || typeof end !== 'string' || !start || !end) {
      return null;
    }
    // ISO `yyyy-MM-dd` strings compare correctly as plain strings.
    return end < start ? { dateRange: true } : null;
  };
}

/** Rejects an ISO date earlier than the user's current local calendar date. */
export function notBeforeToday(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  if (typeof value !== 'string' || value.length === 0) {
    return null;
  }
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return value < `${year}-${month}-${day}` ? { beforeToday: true } : null;
}

/** Group validator: fails when two controls (typically password fields) differ. */
export function matchFields(sourceControl: string, confirmControl: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const source = group.get(sourceControl)?.value;
    const confirm = group.get(confirmControl)?.value;
    if (!confirm) {
      return null;
    }
    return source === confirm ? null : { fieldsMismatch: true };
  };
}

/** Accepts absolute http(s) URLs only; used for the optional profile image. */
export function httpUrlValidator(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  if (typeof value !== 'string' || value.trim().length === 0) {
    return null;
  }
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? null : { httpUrl: true };
  } catch {
    return { httpUrl: true };
  }
}
