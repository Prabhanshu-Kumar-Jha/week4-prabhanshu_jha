import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { ROUTES, USER_ROLES } from '../../../core/constants/app.constants';
import { toUserMessage } from '../../../core/utils/error.util';
import { httpUrlValidator, matchFields, trimmedRequired } from '../../../core/utils/validators';
import { SignupRequest, UserRole } from '../../../models/user.model';
import { AuthService } from '../../../services/auth.service';
import { UserDirectoryService } from '../../../services/user-directory.service';

/**
 * Registration screen. Fields mirror `SignupRequest` exactly; `confirmPassword`
 * is a client-side convenience and is never sent to the backend.
 */
@Component({
  selector: 'app-signup',
  standalone: false,
  templateUrl: './signup.html',
  styleUrl: './signup.css',
})
export class Signup {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly directory = inject(UserDirectoryService);
  private readonly router = inject(Router);

  protected readonly roles = USER_ROLES;
  protected readonly loginRoute = ROUTES.login;
  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group(
    {
      name: ['', [trimmedRequired, Validators.maxLength(100)]],
      username: [
        '',
        [trimmedRequired, Validators.maxLength(80), Validators.pattern(/^[A-Za-z0-9._-]+$/)],
      ],
      email: ['', [trimmedRequired, Validators.email, Validators.maxLength(150)]],
      // `@Size(min = 8)` on SignupRequest.password.
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
      profileImage: ['', [httpUrlValidator, Validators.maxLength(500)]],
      role: ['ASSIGNEE' as UserRole, [Validators.required]],
    },
    { validators: matchFields('password', 'confirmPassword') },
  );

  protected togglePassword(): void {
    this.showPassword.update((visible) => !visible);
  }

  /** Live preview source, or `null` while the URL is empty or malformed. */
  protected previewUrl(): string | null {
    const control = this.form.controls.profileImage;
    const value = control.value.trim();
    return value.length > 0 && control.valid ? value : null;
  }

  protected reset(): void {
    this.form.reset({ role: 'ASSIGNEE' });
    this.errorMessage.set(null);
  }

  protected submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const request: SignupRequest = {
      name: raw.name.trim(),
      username: raw.username.trim(),
      email: raw.email.trim(),
      password: raw.password,
      profileImage: raw.profileImage.trim() === '' ? null : raw.profileImage.trim(),
      role: raw.role,
    };

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.auth
      .signup(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.submitting.set(false);
          // A new user changes the assignee pickers, so drop the cached list.
          this.directory.invalidate();
          void this.router.navigate([ROUTES.login], {
            queryParams: { registered: 'true', email: request.email },
          });
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          this.errorMessage.set(toUserMessage(error, 'The account could not be created.'));
        },
      });
  }
}
