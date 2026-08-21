import { Component } from '@angular/core';

import { ROUTES, dashboardRouteFor } from '../../../core/constants/app.constants';
import { AuthService } from '../../../services/auth.service';

/** Wildcard route target. Sends the visitor somewhere useful for their role. */
@Component({
  selector: 'app-not-found',
  standalone: false,
  templateUrl: './not-found.html',
  styleUrl: './not-found.css',
})
export class NotFound {
  constructor(private readonly auth: AuthService) {}

  protected homeRoute(): string {
    return this.auth.isAuthenticated() ? dashboardRouteFor(this.auth.role()) : ROUTES.login;
  }
}
