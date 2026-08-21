import { FormBuilder, FormControl } from '@angular/forms';

import {
  dateRangeValidator,
  httpUrlValidator,
  matchFields,
  notBeforeToday,
  trimmedRequired,
} from './validators';

describe('trimmedRequired', () => {
  it('rejects whitespace-only values', () => {
    expect(trimmedRequired(new FormControl('   '))).toEqual({ required: true });
  });

  it('accepts values with content', () => {
    expect(trimmedRequired(new FormControl(' Fix login '))).toBeNull();
  });

  it('rejects null', () => {
    expect(trimmedRequired(new FormControl(null))).toEqual({ required: true });
  });
});

describe('dateRangeValidator', () => {
  const fb = new FormBuilder();
  const build = (startDate: string, endDate: string) =>
    fb.group(
      { startDate: [startDate], endDate: [endDate] },
      { validators: dateRangeValidator('startDate', 'endDate') },
    );

  it('rejects an end date before the start date', () => {
    expect(build('2026-08-19', '2026-08-18').errors).toEqual({ dateRange: true });
  });

  it('accepts an end date equal to the start date', () => {
    expect(build('2026-08-19', '2026-08-19').errors).toBeNull();
  });

  it('accepts an end date after the start date', () => {
    expect(build('2026-08-19', '2026-09-01').errors).toBeNull();
  });

  it('stays neutral while either date is still empty', () => {
    expect(build('2026-08-19', '').errors).toBeNull();
  });
});

describe('notBeforeToday', () => {
  const localIsoDate = (offsetDays: number): string => {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  it('rejects a past start date', () => {
    expect(notBeforeToday(new FormControl(localIsoDate(-1)))).toEqual({ beforeToday: true });
  });

  it('accepts today and future dates', () => {
    expect(notBeforeToday(new FormControl(localIsoDate(0)))).toBeNull();
    expect(notBeforeToday(new FormControl(localIsoDate(1)))).toBeNull();
  });
});

describe('matchFields', () => {
  const fb = new FormBuilder();
  const build = (password: string, confirmPassword: string) =>
    fb.group(
      { password: [password], confirmPassword: [confirmPassword] },
      { validators: matchFields('password', 'confirmPassword') },
    );

  it('flags mismatched values', () => {
    expect(build('secret123', 'secret124').errors).toEqual({ fieldsMismatch: true });
  });

  it('accepts identical values', () => {
    expect(build('secret123', 'secret123').errors).toBeNull();
  });

  it('waits until the confirmation is filled in', () => {
    expect(build('secret123', '').errors).toBeNull();
  });
});

describe('httpUrlValidator', () => {
  it('accepts absolute https URLs', () => {
    expect(httpUrlValidator(new FormControl('https://example.com/a.png'))).toBeNull();
  });

  it('treats an empty value as valid because the field is optional', () => {
    expect(httpUrlValidator(new FormControl(''))).toBeNull();
  });

  it('rejects relative paths', () => {
    expect(httpUrlValidator(new FormControl('/avatar.png'))).toEqual({ httpUrl: true });
  });

  it('rejects non-http schemes such as javascript:', () => {
    expect(httpUrlValidator(new FormControl('javascript:alert(1)'))).toEqual({ httpUrl: true });
  });
});
