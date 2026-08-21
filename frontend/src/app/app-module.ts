import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { NgModule, provideBrowserGlobalErrorListeners } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';

import { App } from './app';
import { AppRoutingModule } from './app-routing-module';
import { AssigneeDashboard } from './components/assignee/assignee-dashboard/assignee-dashboard';
import { AssigneeIssueDetail } from './components/assignee/assignee-issue-detail/assignee-issue-detail';
import { Login } from './components/auth/login/login';
import { Signup } from './components/auth/signup/signup';
import { CommentsPage } from './components/comments/comments-page/comments-page';
import { CreateIssue } from './components/issues/create-issue/create-issue';
import { EditIssue } from './components/issues/edit-issue/edit-issue';
import { IssueDetail } from './components/issues/issue-detail/issue-detail';
import { AppShell } from './components/layout/app-shell/app-shell';
import { Header } from './components/layout/header/header';
import { Sidebar } from './components/layout/sidebar/sidebar';
import { NoProjects } from './components/project-owner/no-projects/no-projects';
import { ProjectOwnerDashboard } from './components/project-owner/project-owner-dashboard/project-owner-dashboard';
import { CreateProject } from './components/projects/create-project/create-project';
import { CommentsSection } from './components/shared/comments-section/comments-section';
import { ConfirmDialog } from './components/shared/confirm-dialog/confirm-dialog';
import { IssueBoard } from './components/shared/issue-board/issue-board';
import { IssueCard } from './components/shared/issue-card/issue-card';
import { IssueFilterBar } from './components/shared/issue-filter-bar/issue-filter-bar';
import { NotFound } from './components/shared/not-found/not-found';
import {
  Alert,
  Avatar,
  EmptyState,
  Loading,
  ToastContainer,
} from './components/shared/ui/ui-primitives';
import { Unauthorized } from './components/shared/unauthorized/unauthorized';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { AppDatePipe } from './pipes/app-date.pipe';
import { PriorityLabelPipe, RoleLabelPipe, StatusLabelPipe } from './pipes/enum-label.pipe';

@NgModule({
  declarations: [
    App,
    // Layout
    AppShell,
    Header,
    Sidebar,
    // Auth
    Login,
    Signup,
    CommentsPage,
    // Project owner
    ProjectOwnerDashboard,
    NoProjects,
    CreateProject,
    CreateIssue,
    IssueDetail,
    EditIssue,
    // Assignee
    AssigneeDashboard,
    AssigneeIssueDetail,
    // Shared
    Alert,
    Avatar,
    CommentsSection,
    ConfirmDialog,
    EmptyState,
    IssueBoard,
    IssueCard,
    IssueFilterBar,
    Loading,
    NotFound,
    ToastContainer,
    Unauthorized,
    // Pipes
    AppDatePipe,
    PriorityLabelPipe,
    RoleLabelPipe,
    StatusLabelPipe,
  ],
  imports: [BrowserModule, AppRoutingModule, FormsModule, ReactiveFormsModule],
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
  bootstrap: [App],
})
export class AppModule {}
