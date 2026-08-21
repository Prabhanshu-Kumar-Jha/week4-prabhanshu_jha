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
import { UserResponse } from '../../../models/user.model';
import { AuthService } from '../../../services/auth.service';
import { IssueService } from '../../../services/issue.service';
import { ProjectService } from '../../../services/project.service';
import { UserDirectoryService } from '../../../services/user-directory.service';

/**
 * Project owner home: the owner's projects, the board for the selected one and
 * headline counts across everything they own.
 */
@Component({
  selector: 'app-project-owner-dashboard',
  standalone: false,
  templateUrl: './project-owner-dashboard.html',
  styleUrl: './project-owner-dashboard.css',
})
export class ProjectOwnerDashboard implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  private readonly projectService = inject(ProjectService);
  private readonly issueService = inject(IssueService);
  private readonly directory = inject(UserDirectoryService);

  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly issuesLoading = signal(false);
  protected readonly issuesError = signal<string | null>(null);

  protected readonly projects = signal<readonly ProjectResponse[]>([]);
  protected readonly selectedProjectId = signal<number | null>(null);
  protected readonly assignees = signal<readonly UserResponse[]>([]);
  protected readonly criteria = signal<IssueFilterCriteria>({ ...EMPTY_FILTERS });

  private readonly issues = signal<readonly IssueResponse[]>([]);
  private readonly ownedIssues = signal<readonly IssueResponse[]>([]);
  private readonly userIndex = signal<ReadonlyMap<number, UserResponse>>(new Map());
  /** Every issue in every project the owner owns; drives the headline counts. */
  private readonly ownedIssueCount = signal(0);
  protected readonly assignmentQueueOpen = signal(false);

  protected readonly owner = this.auth.currentUser;

  protected readonly selectedProject = computed<ProjectResponse | null>(
    () => this.projects().find((project) => project.id === this.selectedProjectId()) ?? null,
  );

  protected readonly views = computed<readonly IssueView[]>(() => {
    const users = this.userIndex();
    const project = this.selectedProject();
    if (this.assignmentQueueOpen()) {
      const projects = new Map(this.projects().map((item) => [item.id, item]));
      return this.ownedIssues()
        .filter((issue) => issue.assigneeId === null)
        .map((issue) => ({ issue, project: projects.get(issue.projectId) ?? null, assignee: null }));
    }
    return this.issues().map((issue) => ({
      issue,
      project,
      assignee: issue.assigneeId === null ? null : (users.get(issue.assigneeId) ?? null),
    }));
  });

  protected readonly visibleViews = computed<readonly IssueView[]>(() =>
    filterIssueViews(this.views(), this.criteria()),
  );

  protected readonly filtersActive = computed(() => hasActiveFilters(this.criteria()));

  protected readonly stats = computed(() => {
    const all = this.issues().map((issue) => ({ issue }));
    return {
      projects: this.projects().length,
      issuesOwned: this.ownedIssueCount(),
      inProject: all.length,
      open: all.filter((view) => view.issue.status === 'OPEN').length,
      unassigned: all.filter((view) => view.issue.assigneeId === null).length,
    };
  });

  ngOnInit(): void {
    this.loadWorkspace();
  }

  protected loadWorkspace(): void {
    const ownerId = this.auth.getUserId();
    if (ownerId === null) {
      return;
    }

    this.loading.set(true);
    this.loadError.set(null);

    forkJoin({
      projects: this.projectService.getProjectsByOwner(ownerId),
      users: this.directory.byId(),
      assignees: this.directory.assignees(),
      // A count only: a failure here must not block the dashboard.
      ownedIssues: this.issueService.getIssuesByOwner(ownerId).pipe(catchError(() => of([]))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ projects, users, assignees, ownedIssues }) => {
          this.projects.set(projects);
          this.userIndex.set(users);
          this.assignees.set(assignees);
          this.ownedIssues.set(ownedIssues);
          this.ownedIssueCount.set(ownedIssues.length);
          this.loading.set(false);

          const first = projects[0];
          if (first) {
            this.selectProject(first.id);
          } else {
            this.selectedProjectId.set(null);
            this.issues.set([]);
          }
        },
        error: (error: unknown) => {
          this.loadError.set(toUserMessage(error, 'Your projects could not be loaded.'));
          this.loading.set(false);
        },
      });
  }

  protected selectProject(projectId: number): void {
    this.assignmentQueueOpen.set(false);
    this.criteria.set({ ...EMPTY_FILTERS });
    this.selectedProjectId.set(projectId);
    this.loadIssues(projectId);
  }

  protected onProjectChange(value: string): void {
    const id = Number(value);
    if (Number.isFinite(id)) {
      this.selectProject(id);
    }
  }

  protected onCriteriaChange(criteria: IssueFilterCriteria): void {
    this.criteria.set(criteria);
  }

  protected showAssignmentQueue(): void {
    this.assignmentQueueOpen.set(true);
    this.criteria.set({ ...EMPTY_FILTERS });
  }

  protected showProjectBoard(): void {
    this.assignmentQueueOpen.set(false);
    this.criteria.set({ ...EMPTY_FILTERS });
  }

  protected reloadIssues(): void {
    const projectId = this.selectedProjectId();
    if (projectId !== null) {
      this.loadIssues(projectId);
    }
  }

  private loadIssues(projectId: number): void {
    this.issuesLoading.set(true);
    this.issuesError.set(null);

    this.issueService
      .getIssuesByProject(projectId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (issues) => {
          // A late response for a project the user already switched away from
          // must not overwrite the current board.
          if (this.selectedProjectId() === projectId) {
            this.issues.set(issues);
            this.issuesLoading.set(false);
          }
        },
        error: (error: unknown) => {
          if (this.selectedProjectId() === projectId) {
            this.issuesError.set(
              toUserMessage(error, 'Issues for this project could not be loaded.'),
            );
            this.issuesLoading.set(false);
          }
        },
      });
  }
}
