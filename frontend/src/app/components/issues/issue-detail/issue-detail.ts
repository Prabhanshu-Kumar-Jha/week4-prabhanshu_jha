import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';

import { ROUTES } from '../../../core/constants/app.constants';
import { toUserMessage } from '../../../core/utils/error.util';
import { IssueResponse } from '../../../models/issue.model';
import { ProjectResponse } from '../../../models/project.model';
import { UserResponse } from '../../../models/user.model';
import { AuthService } from '../../../services/auth.service';
import { IssueService } from '../../../services/issue.service';
import { ProjectService } from '../../../services/project.service';
import { ToastService } from '../../../services/toast.service';
import { UserDirectoryService } from '../../../services/user-directory.service';

/** Project-owner view of a single issue, with edit, delete and the comment timeline. */
@Component({
  selector: 'app-issue-detail',
  standalone: false,
  templateUrl: './issue-detail.html',
  styleUrl: './issue-detail.css',
})
export class IssueDetail implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  protected readonly issue = signal<IssueResponse | null>(null);
  protected readonly project = signal<ProjectResponse | null>(null);
  protected readonly assignee = signal<UserResponse | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly deleting = signal(false);
  protected readonly confirmingDelete = signal(false);
  protected readonly dashboardRoute = ROUTES.ownerDashboard;

  /**
   * comment-service accepts a comment only from the issue's assignee or the
   * owner of its project. Mirrored here to hide a composer that would 403.
   */
  protected readonly canComment = computed(() => {
    const userId = this.auth.getUserId();
    if (userId === null) {
      return false;
    }
    return this.project()?.ownerId === userId || this.issue()?.assigneeId === userId;
  });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly issues: IssueService,
    private readonly projects: ProjectService,
    private readonly directory: UserDirectoryService,
    private readonly auth: AuthService,
    private readonly toast: ToastService,
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('id'))),
        switchMap((id) => {
          this.loading.set(true);
          this.loadError.set(null);
          if (!Number.isInteger(id) || id <= 0) {
            return of({ error: 'That issue reference is not valid.' as const });
          }
          return this.issues.getIssueById(id).pipe(
            switchMap((issue) =>
              forkJoin({
                // Neither lookup is essential to render the issue itself.
                project: this.projects
                  .getProjectById(issue.projectId)
                  .pipe(catchError(() => of(null))),
                users: this.directory.byId(),
              }).pipe(map(({ project, users }) => ({ issue, project, users }))),
            ),
            catchError((error: unknown) =>
              of({ error: toUserMessage(error, 'This issue could not be loaded.') }),
            ),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        this.loading.set(false);
        if ('error' in result) {
          this.loadError.set(result.error);
          this.issue.set(null);
          return;
        }
        this.issue.set(result.issue);
        this.project.set(result.project);
        this.assignee.set(
          result.issue.assigneeId === null
            ? null
            : (result.users.get(result.issue.assigneeId) ?? null),
        );
      });
  }

  protected requestDelete(): void {
    this.confirmingDelete.set(true);
  }

  protected cancelDelete(): void {
    this.confirmingDelete.set(false);
  }

  protected confirmDelete(): void {
    const current = this.issue();
    if (!current || this.deleting()) {
      return;
    }

    this.deleting.set(true);
    this.issues
      .deleteIssue(current.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deleting.set(false);
          this.confirmingDelete.set(false);
          this.toast.success(`Issue ISS-${current.id} deleted.`);
          void this.router.navigate([ROUTES.ownerDashboard]);
        },
        error: (error: unknown) => {
          // The page state is untouched, so the user can retry or navigate away.
          this.deleting.set(false);
          this.confirmingDelete.set(false);
          this.toast.error(toUserMessage(error, 'The issue could not be deleted.'));
        },
      });
  }
}
