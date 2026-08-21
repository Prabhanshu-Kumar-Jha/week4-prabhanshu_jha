import { Pipe, PipeTransform } from '@angular/core';

/**
 * Formats the backend's `LocalDate` / `LocalDateTime` strings.
 *
 * Jackson serialises them without a timezone (`2026-08-19T10:15:30`), which
 * `new Date(...)` would read as local time anyway — that is the intent here, so
 * the raw value is parsed directly rather than being coerced to UTC.
 */
@Pipe({ name: 'appDate', standalone: false, pure: true })
export class AppDatePipe implements PipeTransform {
  transform(value: string | null | undefined, mode: 'date' | 'datetime' = 'date'): string {
    if (!value) {
      return '—';
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return value;
    }
    const options: Intl.DateTimeFormatOptions =
      mode === 'datetime'
        ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
        : { day: '2-digit', month: 'short', year: 'numeric' };
    return new Intl.DateTimeFormat('en-GB', options).format(parsed);
  }
}
