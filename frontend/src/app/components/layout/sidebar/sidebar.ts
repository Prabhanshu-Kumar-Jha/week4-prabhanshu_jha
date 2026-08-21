import { Component, EventEmitter, Output, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { ROUTES } from '../../../core/constants/app.constants';
import { AuthService } from '../../../services/auth.service';

interface NavLink {
  label: string;
  route: string;
  /** Exact matching keeps a dashboard link from staying active on child routes. */
  exact: boolean;
}

const OWNER_LINKS: readonly NavLink[] = [
  { label: 'Dashboard', route: ROUTES.ownerDashboard, exact: true },
  { label: 'My Issues', route: '/owner/my-issues', exact: true },
  { label: 'Comments', route: '/owner/comments', exact: true },
  { label: 'Create Project', route: '/owner/projects/new', exact: true },
  { label: 'Create Issue', route: '/owner/issues/new', exact: true },
];

const ASSIGNEE_LINKS: readonly NavLink[] = [
  { label: 'Dashboard', route: ROUTES.assigneeDashboard, exact: true },
  { label: 'Comments', route: '/assignee/comments', exact: true },
];

/** Primary navigation. Only shows destinations the current role may open. */
@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly drawerOpen = input(false);
  @Output() readonly closeRequested = new EventEmitter<void>();

  protected readonly user = this.auth.currentUser;
  protected readonly links = computed<readonly NavLink[]>(() =>
    this.auth.role() === 'PROJECT_OWNER' ? OWNER_LINKS : ASSIGNEE_LINKS,
  );

  protected logout(): void {
    this.auth.logout();
    void this.router.navigate([ROUTES.login]);
  }
}
