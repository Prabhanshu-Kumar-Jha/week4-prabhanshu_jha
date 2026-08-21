import { Component, EventEmitter, Input, Output, computed, inject, input } from '@angular/core';

import { Toast, ToastService } from '../../../services/toast.service';

/**
 * The small, presentation-only building blocks shared by every screen. They are
 * grouped in one file because each is a handful of lines and they are always
 * used together; larger components keep their own folder.
 */

/** Inline "loading…" block used while a request is in flight. */
@Component({
  selector: 'app-loading',
  standalone: false,
  template: `
    <div class="loading" role="status" aria-live="polite">
      <span class="spinner" aria-hidden="true"></span>
      <span>{{ label() }}</span>
    </div>
  `,
  styles: `
    .loading {
      display: flex;
      gap: 10px;
      align-items: center;
      justify-content: center;
      padding: 32px 16px;
      color: var(--ink-500);
      font-size: 0.9rem;
    }
  `,
})
export class Loading {
  readonly label = input('Loading…');
}

/** Neutral placeholder for "nothing here yet" states. */
@Component({
  selector: 'app-empty-state',
  standalone: false,
  template: `
    <div class="empty">
      <p class="empty-title">{{ title() }}</p>
      @if (message()) {
        <p class="empty-message">{{ message() }}</p>
      }
      <ng-content />
    </div>
  `,
  styles: `
    .empty {
      display: flex;
      flex-direction: column;
      gap: 8px;
      align-items: center;
      padding: 40px 20px;
      text-align: center;
    }
    .empty-title {
      font-weight: 650;
      color: var(--ink-700);
    }
    .empty-message {
      max-width: 46ch;
      font-size: 0.88rem;
      color: var(--ink-500);
    }
  `,
})
export class EmptyState {
  readonly title = input.required<string>();
  readonly message = input<string>('');
}

/** Dismissible banner for request-level errors and confirmations. */
@Component({
  selector: 'app-alert',
  standalone: false,
  template: `
    <div class="alert" [class]="'alert alert-' + kind()" [attr.role]="ariaRole()">
      <span class="alert-body">{{ message() }}</span>
      @if (dismissible()) {
        <button
          type="button"
          class="alert-close"
          (click)="dismissed.emit()"
          aria-label="Dismiss message"
        >
          &times;
        </button>
      }
    </div>
  `,
  styles: `
    .alert-body {
      flex: 1;
    }
    .alert-close {
      font: inherit;
      font-size: 1.2rem;
      line-height: 1;
      color: inherit;
      background: none;
      border: 0;
      cursor: pointer;
    }
  `,
})
export class Alert {
  readonly kind = input<'error' | 'success' | 'info'>('error');
  readonly message = input.required<string>();
  readonly dismissible = input(false);
  @Output() readonly dismissed = new EventEmitter<void>();

  protected readonly ariaRole = computed(() => (this.kind() === 'error' ? 'alert' : 'status'));
}

/** Profile picture with a generated initials fallback. */
@Component({
  selector: 'app-avatar',
  standalone: false,
  template: `
    @if (imageUrl(); as src) {
      <img
        class="avatar"
        [src]="src"
        [alt]="''"
        [style.width.px]="size()"
        [style.height.px]="size()"
        (error)="onImageError()"
      />
    } @else {
      <span
        class="avatar avatar-fallback"
        aria-hidden="true"
        [style.width.px]="size()"
        [style.height.px]="size()"
        [style.font-size.px]="size() * 0.4"
        >{{ initials() }}</span
      >
    }
  `,
  styles: `
    .avatar {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: none;
      object-fit: cover;
      border-radius: 50%;
      background: var(--surface-muted);
      border: 1px solid var(--line);
    }
    .avatar-fallback {
      font-weight: 700;
      color: var(--accent-600);
      background: var(--accent-soft);
      border-color: #f0dcae;
      letter-spacing: 0.02em;
    }
  `,
})
export class Avatar {
  /** Untrusted URL from the API: rendered through `[src]`, never as markup. */
  @Input() set src(value: string | null | undefined) {
    this.failed = false;
    this.rawSrc = value ?? null;
  }
  @Input() name: string | null | undefined = '';
  readonly size = input(36);

  private rawSrc: string | null = null;
  private failed = false;

  protected imageUrl(): string | null {
    if (this.failed || !this.rawSrc) {
      return null;
    }
    return /^https?:\/\//i.test(this.rawSrc.trim()) ? this.rawSrc.trim() : null;
  }

  protected onImageError(): void {
    this.failed = true;
  }

  protected initials(): string {
    const parts = (this.name ?? '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      return '?';
    }
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  }
}

/** Application-wide toast outlet, rendered once in the root template. */
@Component({
  selector: 'app-toast-container',
  standalone: false,
  template: `
    <div class="toasts" aria-live="polite" aria-atomic="false">
      @for (toast of toasts(); track toast.id) {
        <div
          class="toast"
          [class]="'toast toast-' + toast.kind"
          [attr.role]="toast.kind === 'error' ? 'alert' : 'status'"
        >
          <span>{{ toast.message }}</span>
          <button type="button" (click)="dismiss(toast)" aria-label="Dismiss notification">
            &times;
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .toasts {
      position: fixed;
      inset-block-end: 20px;
      inset-inline-end: 20px;
      z-index: 60;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-width: min(360px, calc(100vw - 32px));
    }
    .toast {
      display: flex;
      gap: 12px;
      align-items: flex-start;
      padding: 12px 14px;
      font-size: 0.88rem;
      color: #fff;
      background: var(--charcoal-800);
      border-radius: var(--radius);
      box-shadow: var(--shadow-lg);
    }
    .toast-success {
      background: var(--success-600);
    }
    .toast-error {
      background: var(--danger-600);
    }
    .toast button {
      font: inherit;
      font-size: 1.1rem;
      line-height: 1;
      color: inherit;
      background: none;
      border: 0;
      cursor: pointer;
    }
  `,
})
export class ToastContainer {
  private readonly service = inject(ToastService);

  protected readonly toasts = this.service.toasts;

  protected dismiss(toast: Toast): void {
    this.service.dismiss(toast.id);
  }
}
