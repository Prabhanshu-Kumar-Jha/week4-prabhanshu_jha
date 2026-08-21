import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { ISSUE_PRIORITIES, ISSUE_STATUSES, ROUTES } from '../../../core/constants/app.constants';
import { toUserMessage } from '../../../core/utils/error.util';
import { trimmedRequired } from '../../../core/utils/validators';
import { IssuePriority, IssueRequest, IssueStatus } from '../../../models/issue.model';
import { ProjectResponse } from '../../../models/project.model';
import { UserResponse } from '../../../models/user.model';
import { AuthService } from '../../../services/auth.service';
import { IssueService } from '../../../services/issue.service';
import { ProjectService } from '../../../services/project.service';
import { ToastService } from '../../../services/toast.service';
import { UserDirectoryService } from '../../../services/user-directory.service';

const EMPTY_FORM = {
  summary: '',
  description: '',
  projectId: '',
  assigneeId: '',
  priority: 'MEDIUM' as IssuePriority,
  status: 'OPEN' as IssueStatus,
};

/**
 * Reactive form over `IssueRequest`. Only the six fields the DTO declares are
 * sent — the backend has no type, tag, sprint or story-point columns.
 */
@Component({
  selector: 'app-create-issue',
  standalone: false,
  templateUrl: './create-issue.html',
  styleUrl: './create-issue.css',
})
export class CreateIssue implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly projectService = inject(ProjectService);
  private readonly issues = inject(IssueService);
  private readonly directory = inject(UserDirectoryService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly priorities = ISSUE_PRIORITIES;
  protected readonly statuses = ISSUE_STATUSES;
  protected readonly dashboardRoute = ROUTES.ownerDashboard;

  protected readonly projects = signal<readonly ProjectResponse[]>([]);
  protected readonly assignees = signal<readonly UserResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    summary: ['', [trimmedRequired, Validators.maxLength(200)]],
    description: ['', [Validators.maxLength(2000)]],
    projectId: ['', [Validators.required]],
    assigneeId: [''],
    priority: ['MEDIUM' as IssuePriority, [Validators.required]],
    status: ['OPEN' as IssueStatus, [Validators.required]],
  });

  ngOnInit(): void {
    this.loadReferenceData();
  }

  protected loadReferenceData(): void {
    const ownerId = this.auth.getUserId();
    if (ownerId === null) {
      return;
    }

    this.loading.set(true);
    this.loadError.set(null);

    forkJoin({
      projects: this.projectService.getProjectsByOwner(ownerId),
      assignees: this.directory.assignees(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ projects, assignees }) => {
          this.projects.set(projects);
          const owner = this.auth.getCurrentUser();
          this.assignees.set(
            owner ? [owner, ...assignees.filter((user) => user.id !== owner.id)] : assignees,
          );
          this.loading.set(false);
          this.preselectProject(projects);
        },
        error: (error: unknown) => {
          this.loadError.set(toUserMessage(error, 'Projects and assignees could not be loaded.'));
          this.loading.set(false);
        },
      });
  }

  protected reset(): void {
    this.form.reset(EMPTY_FORM);
    this.preselectProject(this.projects());
    this.errorMessage.set(null);
  }

  protected submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const request: IssueRequest = {
      summary: raw.summary.trim(),
      description: raw.description.trim() === '' ? null : raw.description.trim(),
      projectId: Number(raw.projectId),
      assigneeId: raw.assigneeId === '' ? null : Number(raw.assigneeId),
      priority: raw.priority,
      status: raw.status,
    };

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.issues
      .createIssue(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (issue) => {
          this.submitting.set(false);
          this.toast.success(`Issue ISS-${issue.id} created.`);
          void this.router.navigate(['/owner/issues', issue.id]);
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          this.errorMessage.set(toUserMessage(error, 'The issue could not be created.'));
        },
      });
  }

  /** Honours `?projectId=` from the dashboard, otherwise picks the first project. */
  private preselectProject(projects: readonly ProjectResponse[]): void {
    const requested = Number(this.route.snapshot.queryParamMap.get('projectId'));
    const match = projects.find((project) => project.id === requested) ?? projects[0];
    if (match) {
      this.form.controls.projectId.setValue(String(match.id));
    }
  }
}
