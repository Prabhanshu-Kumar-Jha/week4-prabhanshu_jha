import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { toUserMessage } from '../../../core/utils/error.util';
import {
  EMPTY_FILTERS,
  IssueFilterCriteria,
  filterIssueViews,
  hasActiveFilters,
} from '../../../core/utils/issue-filter';
import { IssueResponse, IssueView } from '../../../models/issue.model';
import { ProjectResponse } from '../../../models/project.model';
import { AuthService } from '../../../services/auth.service';
import { IssueService } from '../../../services/issue.service';
import { ProjectService } from '../../../services/project.service';

/** Assignee home: only the issues `GET /api/issues/assignee/{id}` returns for them. */
@Component({
  selector: 'app-assignee-dashboard',
  standalone: false,
  templateUrl: './assignee-dashboard.html',
  styleUrl: './assignee-dashboard.css',
})
export class AssigneeDashboard implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  private readonly issueService = inject(IssueService);
  private readonly projects = inject(ProjectService);

  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly criteria = signal<IssueFilterCriteria>({ ...EMPTY_FILTERS });

  private readonly issues = signal<readonly IssueResponse[]>([]);
  private readonly projectIndex = signal<ReadonlyMap<number, ProjectResponse>>(new Map());

  protected readonly user = this.auth.currentUser;
  protected readonly detailRoute = computed(() =>
    this.auth.role() === 'PROJECT_OWNER' ? '/owner/issues' : '/assignee/issues',
  );

  protected readonly views = computed<readonly IssueView[]>(() => {
    const projects = this.projectIndex();
    const me = this.auth.getCurrentUser();
    return this.issues().map((issue) => ({
      issue,
      project: projects.get(issue.projectId) ?? null,
      assignee: me,
    }));
  });

  protected readonly visibleViews = computed<readonly IssueView[]>(() =>
    filterIssueViews(this.views(), this.criteria()),
  );

  protected readonly filtersActive = computed(() => hasActiveFilters(this.criteria()));

  protected readonly stats = computed(() => {
    const all = this.views();
    return {
      total: all.length,
      open: all.filter((view) => view.issue.status === 'OPEN').length,
      inProgress: all.filter((view) => view.issue.status === 'IN_PROGRESS').length,
      blocked: all.filter((view) => view.issue.status === 'BLOCKED').length,
      done: all.filter((view) => view.issue.status === 'RESOLVED' || view.issue.status === 'CLOSED')
        .length,
    };
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    const userId = this.auth.getUserId();
    if (userId === null) {
      return;
    }

    this.loading.set(true);
    this.loadError.set(null);

    forkJoin({
      issues: this.issueService.getIssuesByAssignee(userId),
      // Project names are a nicety; the board still works without them.
      projects: this.projects.getAllProjects().pipe(catchError(() => of<ProjectResponse[]>([]))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ issues, projects }) => {
          this.issues.set(issues);
          this.projectIndex.set(new Map(projects.map((project) => [project.id, project])));
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loadError.set(toUserMessage(error, 'Your assigned issues could not be loaded.'));
          this.loading.set(false);
        },
      });
  }

  protected onCriteriaChange(criteria: IssueFilterCriteria): void {
    this.criteria.set(criteria);
  }
}
