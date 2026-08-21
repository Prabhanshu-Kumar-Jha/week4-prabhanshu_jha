import { inject, NgModule } from '@angular/core';
import { CanActivateFn, Router, RouterModule, Routes, UrlTree } from '@angular/router';

import { AssigneeDashboard } from './components/assignee/assignee-dashboard/assignee-dashboard';
import { AssigneeIssueDetail } from './components/assignee/assignee-issue-detail/assignee-issue-detail';
import { Login } from './components/auth/login/login';
import { Signup } from './components/auth/signup/signup';
import { CommentsPage } from './components/comments/comments-page/comments-page';
import { CreateIssue } from './components/issues/create-issue/create-issue';
import { EditIssue } from './components/issues/edit-issue/edit-issue';
import { IssueDetail } from './components/issues/issue-detail/issue-detail';
import { AppShell } from './components/layout/app-shell/app-shell';
import { ProjectOwnerDashboard } from './components/project-owner/project-owner-dashboard/project-owner-dashboard';
import { CreateProject } from './components/projects/create-project/create-project';
import { NotFound } from './components/shared/not-found/not-found';
import { Unauthorized } from './components/shared/unauthorized/unauthorized';
import { ROUTES as APP_ROUTES, dashboardRouteFor } from './core/constants/app.constants';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { roleGuard, RoleRouteData } from './core/guards/role.guard';
import { AuthService } from './services/auth.service';

/** Sends `/` to the login page or to the dashboard the current role belongs on. */
const rootRedirect: CanActivateFn = (): UrlTree => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const session = auth.getSession();
  return router.parseUrl(session === null ? APP_ROUTES.login : dashboardRouteFor(session.role));
};

const ownerData: RoleRouteData = { roles: ['PROJECT_OWNER'] };
const assigneeData: RoleRouteData = { roles: ['ASSIGNEE'] };

const routes: Routes = [
  { path: '', pathMatch: 'full', canActivate: [rootRedirect], children: [] },
  { path: 'login', component: Login, canActivate: [guestGuard], title: 'Sign in · Issue Tracker' },
  {
    path: 'signup',
    component: Signup,
    canActivate: [guestGuard],
    title: 'Create account · Issue Tracker',
  },

  {
    path: '',
    component: AppShell,
    canActivate: [authGuard],
    children: [
      {
        path: 'owner',
        canActivate: [roleGuard],
        data: ownerData,
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
          {
            path: 'dashboard',
            component: ProjectOwnerDashboard,
            title: 'Dashboard · Issue Tracker',
          },
          {
            path: 'my-issues',
            component: AssigneeDashboard,
            title: 'My issues · Issue Tracker',
          },
          { path: 'comments', component: CommentsPage, title: 'Comments · Issue Tracker' },
          {
            path: 'projects/new',
            component: CreateProject,
            title: 'Create project · Issue Tracker',
          },
          { path: 'issues/new', component: CreateIssue, title: 'Create issue · Issue Tracker' },
          { path: 'issues/:id', component: IssueDetail, title: 'Issue · Issue Tracker' },
          { path: 'issues/:id/edit', component: EditIssue, title: 'Edit issue · Issue Tracker' },
        ],
      },
      {
        path: 'assignee',
        canActivate: [roleGuard],
        data: assigneeData,
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
          { path: 'dashboard', component: AssigneeDashboard, title: 'My issues · Issue Tracker' },
          { path: 'comments', component: CommentsPage, title: 'Comments · Issue Tracker' },
          { path: 'issues/:id', component: AssigneeIssueDetail, title: 'Issue · Issue Tracker' },
        ],
      },
      { path: 'unauthorized', component: Unauthorized, title: 'Not permitted · Issue Tracker' },
    ],
  },

  { path: '**', component: NotFound, title: 'Page not found · Issue Tracker' },
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, {
      scrollPositionRestoration: 'top',
      // Guards run again on the same route, which keeps a stale tab honest.
      onSameUrlNavigation: 'reload',
    }),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {}
