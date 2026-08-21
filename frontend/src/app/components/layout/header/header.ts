import { Component, EventEmitter, Output, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { ROUTES } from '../../../core/constants/app.constants';
import { AuthService } from '../../../services/auth.service';

/** Top bar: mobile menu trigger, signed-in identity and sign-out. */
@Component({
  selector: 'app-header',
  standalone: false,
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly drawerOpen = input(false);
  @Output() readonly menuToggled = new EventEmitter<void>();

  protected readonly user = this.auth.currentUser;
  protected readonly workspaceLabel = computed(() =>
    this.auth.role() === 'PROJECT_OWNER' ? 'Project owner workspace' : 'Assignee workspace',
  );

  protected logout(): void {
    this.auth.logout();
    void this.router.navigate([ROUTES.login]);
  }
}
