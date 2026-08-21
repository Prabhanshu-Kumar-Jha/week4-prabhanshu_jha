import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { ROUTES, dashboardRouteFor } from '../../../core/constants/app.constants';
import { toUserMessage } from '../../../core/utils/error.util';
import { AuthService } from '../../../services/auth.service';

/**
 * Sign-in screen.
 *
 * Uses a template-driven form, as the case study specifies for this page; the
 * richer signup and issue forms are reactive.
 */
@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  protected readonly model = { email: '', password: '' };
  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly signupRoute = ROUTES.signup;

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    if (params.get('reason') === 'expired') {
      this.notice.set('Your session expired. Please sign in again.');
    } else if (params.get('registered') === 'true') {
      this.notice.set('Account created. Sign in with your new credentials.');
      this.model.email = params.get('email') ?? '';
    }
  }

  protected togglePassword(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected submit(form: NgForm): void {
    if (form.invalid || this.submitting()) {
      form.control.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.auth
      .login({ email: this.model.email.trim(), password: this.model.password })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (session) => {
          this.submitting.set(false);
          const redirectTo = this.route.snapshot.queryParamMap.get('redirectTo');
          void this.router.navigateByUrl(redirectTo ?? dashboardRouteFor(session.role));
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          // The backend answers 400 "Invalid credentials" for both unknown
          // e-mail and wrong password, which is the behaviour we want to keep.
          this.errorMessage.set(toUserMessage(error, 'Sign-in failed. Please try again.'));
        },
      });
  }
}
