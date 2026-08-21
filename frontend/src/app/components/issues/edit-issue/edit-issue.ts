import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { ISSUE_PRIORITIES, ISSUE_STATUSES, ROUTES } from '../../../core/constants/app.constants';
import { toUserMessage } from '../../../core/utils/error.util';
import { trimmedRequired } from '../../../core/utils/validators';
import {
  IssuePriority,
  IssueRequest,
  IssueResponse,
  IssueStatus,
} from '../../../models/issue.model';
import { ProjectResponse } from '../../../models/project.model';
import { UserResponse } from '../../../models/user.model';
import { AuthService } from '../../../services/auth.service';
import { IssueService } from '../../../services/issue.service';
import { ProjectService } from '../../../services/project.service';
import { ToastService } from '../../../services/toast.service';
import { UserDirectoryService } from '../../../services/user-directory.service';

interface IssueFormValue {
  summary: string;
  description: string;
  projectId: string;
  assigneeId: string;
  priority: IssuePriority;
  status: IssueStatus;
}

/**
 * Edits an existing issue. The form is seeded from the server's own response and
 * always submits the complete `IssueRequest`, because `PUT /api/issues/{id}`
 * replaces every mapped field rather than patching.
 */
@Component({
  selector: 'app-edit-issue',
  standalone: false,
  templateUrl: './edit-issue.html',
  styleUrl: './edit-issue.css',
})
export class EditIssue implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly issues = inject(IssueService);
  private readonly projectService = inject(ProjectService);
  private readonly directory = inject(UserDirectoryService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly priorities = ISSUE_PRIORITIES;
  protected readonly statuses = ISSUE_STATUSES;
  protected readonly dashboardRoute = ROUTES.ownerDashboard;

  protected readonly issue = signal<IssueResponse | null>(null);
  protected readonly projects = signal<readonly ProjectResponse[]>([]);
  protected readonly assignees = signal<readonly UserResponse[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    summary: ['', [trimmedRequired, Validators.maxLength(200)]],
    description: ['', [Validators.maxLength(2000)]],
    projectId: ['', [Validators.required]],
    assigneeId: [''],
    priority: ['MEDIUM' as IssuePriority, [Validators.required]],
    status: ['OPEN' as IssueStatus, [Validators.required]],
  });

  /** Tracks the live form value so "unchanged" can disable the save button. */
  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  private pristineValue: IssueFormValue | null = null;

  protected readonly dirtyFromServer = computed(() => {
    // Depend on the value signal so the comparison re-runs on every edit; the
    // raw value below is read from the form for its precise types.
    this.formValue();
    const baseline = this.pristineValue;
    if (!baseline) {
      return false;
    }
    const current = this.form.getRawValue();
    return (
      current.summary !== baseline.summary ||
      current.description !== baseline.description ||
      current.projectId !== baseline.projectId ||
      current.assigneeId !== baseline.assigneeId ||
      current.priority !== baseline.priority ||
      current.status !== baseline.status
    );
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    const ownerId = this.auth.getUserId();
    if (!Number.isInteger(id) || id <= 0 || ownerId === null) {
      this.loadError.set('That issue reference is not valid.');
      this.loading.set(false);
      return;
    }

    forkJoin({
      issue: this.issues.getIssueById(id),
      projects: this.projectService.getProjectsByOwner(ownerId),
      assignees: this.directory.assignees(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ issue, projects, assignees }) => {
          this.issue.set(issue);
          this.projects.set(projects);
          const owner = this.auth.getCurrentUser();
          this.assignees.set(
            owner ? [owner, ...assignees.filter((user) => user.id !== owner.id)] : assignees,
          );
          this.seedForm(issue);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loadError.set(toUserMessage(error, 'This issue could not be loaded for editing.'));
          this.loading.set(false);
        },
      });
  }

  /** Restores the values exactly as the server last returned them. */
  protected resetToServerValues(): void {
    const current = this.issue();
    if (current) {
      this.seedForm(current);
      this.errorMessage.set(null);
    }
  }

  protected submit(): void {
    const current = this.issue();
    if (!current || this.form.invalid || this.saving() || !this.dirtyFromServer()) {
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

    this.saving.set(true);
    this.errorMessage.set(null);

    this.issues
      .updateIssue(current.id, request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.issue.set(updated);
          this.seedForm(updated);
          this.toast.success(`Issue ISS-${updated.id} updated.`);
          void this.router.navigate(['/owner/issues', updated.id]);
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.errorMessage.set(toUserMessage(error, 'The issue could not be updated.'));
        },
      });
  }

  private seedForm(issue: IssueResponse): void {
    const value: IssueFormValue = {
      summary: issue.summary,
      description: issue.description ?? '',
      projectId: String(issue.projectId),
      assigneeId: issue.assigneeId === null ? '' : String(issue.assigneeId),
      priority: issue.priority,
      status: issue.status,
    };
    this.pristineValue = value;
    this.form.reset(value);
  }

  /**
   * The issue may belong to a project the picker does not list (for instance if
   * ownership changed). Keeping the current option prevents a silent re-parent.
   */
  protected readonly projectOptions = computed<readonly ProjectResponse[]>(() => {
    const current = this.issue();
    const known = this.projects();
    if (!current || known.some((project) => project.id === current.projectId)) {
      return known;
    }
    return [
      ...known,
      {
        id: current.projectId,
        name: `Project #${current.projectId}`,
        description: null,
        ownerId: 0,
        startDate: '',
        endDate: null,
      },
    ];
  });
}
