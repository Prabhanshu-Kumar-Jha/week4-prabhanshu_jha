import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';

import { ISSUE_STATUSES, ROUTES } from '../../../core/constants/app.constants';
import { toUserMessage } from '../../../core/utils/error.util';
import { IssueResponse, IssueStatus } from '../../../models/issue.model';
import { ProjectResponse } from '../../../models/project.model';
import { AuthService } from '../../../services/auth.service';
import { IssueService } from '../../../services/issue.service';
import { ProjectService } from '../../../services/project.service';
import { ToastService } from '../../../services/toast.service';

/**
 * Assignee view of a single issue. The only write available here is the status,
 * which still goes through the full `PUT /api/issues/{id}` payload so no other
 * field is blanked.
 */
@Component({
  selector: 'app-assignee-issue-detail',
  standalone: false,
  templateUrl: './assignee-issue-detail.html',
  styleUrl: './assignee-issue-detail.css',
})
export class AssigneeIssueDetail implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statuses = ISSUE_STATUSES;
  protected readonly dashboardRoute = ROUTES.assigneeDashboard;

  protected readonly issue = signal<IssueResponse | null>(null);
  protected readonly project = signal<ProjectResponse | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly draftStatus = signal<IssueStatus | null>(null);

  protected readonly statusChanged = computed(
    () => this.draftStatus() !== null && this.draftStatus() !== this.issue()?.status,
  );

  /** comment-service only accepts the assignee or the project owner as author. */
  protected readonly canComment = computed(() => {
    const userId = this.auth.getUserId();
    return userId !== null && this.issue()?.assigneeId === userId;
  });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly issues: IssueService,
    private readonly projects: ProjectService,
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
            return of({ error: 'That issue reference is not valid.' });
          }
          return this.issues.getIssueById(id).pipe(
            switchMap((issue) =>
              forkJoin({
                project: this.projects
                  .getProjectById(issue.projectId)
                  .pipe(catchError(() => of(null))),
              }).pipe(map(({ project }) => ({ issue, project }))),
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
        this.draftStatus.set(result.issue.status);
      });
  }

  protected onStatusSelected(value: string): void {
    this.draftStatus.set(value as IssueStatus);
  }

  protected saveStatus(): void {
    const current = this.issue();
    const next = this.draftStatus();
    if (!current || next === null || !this.statusChanged() || this.saving()) {
      return;
    }

    this.saving.set(true);
    this.saveError.set(null);

    this.issues
      .updateIssueStatus(current, next)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          // Only after the server confirms is the displayed issue replaced.
          this.issue.set(updated);
          this.draftStatus.set(updated.status);
          this.saving.set(false);
          this.toast.success('Status updated.');
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.draftStatus.set(current.status);
          this.saveError.set(
            toUserMessage(error, 'The status could not be updated. Your change was not saved.'),
          );
        },
      });
  }
}
