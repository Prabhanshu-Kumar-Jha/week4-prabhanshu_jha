import { Component } from '@angular/core';

import { ROUTES, dashboardRouteFor, roleLabel } from '../../../core/constants/app.constants';
import { AuthService } from '../../../services/auth.service';

/** Shown when the role guard blocks a route meant for the other role. */
@Component({
  selector: 'app-unauthorized',
  standalone: false,
  templateUrl: './unauthorized.html',
  styleUrl: './unauthorized.css',
})
export class Unauthorized {
  constructor(private readonly auth: AuthService) {}

  protected roleName(): string {
    return roleLabel(this.auth.role());
  }

  protected homeRoute(): string {
    return this.auth.isAuthenticated() ? dashboardRouteFor(this.auth.role()) : ROUTES.login;
  }
}
