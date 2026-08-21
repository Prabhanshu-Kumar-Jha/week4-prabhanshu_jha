import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';

import { toUserMessage } from '../../../core/utils/error.util';
import { CommentResponse } from '../../../models/comment.model';
import { IssueResponse } from '../../../models/issue.model';
import { ProjectResponse } from '../../../models/project.model';
import { UserResponse } from '../../../models/user.model';
import { AuthService } from '../../../services/auth.service';
import { CommentService } from '../../../services/comment.service';
import { IssueService } from '../../../services/issue.service';
import { ProjectService } from '../../../services/project.service';
import { UserDirectoryService } from '../../../services/user-directory.service';

interface CommentPageView {
  comment: CommentResponse;
  issue: IssueResponse | null;
  project: ProjectResponse | null;
  author: UserResponse | null;
}

type CommentScope = 'ALL' | 'MINE';
type CommentSort = 'NEWEST' | 'OLDEST';

@Component({
  selector: 'app-comments-page',
  standalone: false,
  templateUrl: './comments-page.html',
  styleUrl: './comments-page.css',
})
export class CommentsPage implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  private readonly comments = inject(CommentService);
  private readonly issues = inject(IssueService);
  private readonly projects = inject(ProjectService);
  private readonly directory = inject(UserDirectoryService);

  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly search = signal('');
  protected readonly scope = signal<CommentScope>('ALL');
  protected readonly selectedProject = signal('');
  protected readonly selectedIssue = signal('');
  protected readonly selectedAuthor = signal('');
  protected readonly sort = signal<CommentSort>('NEWEST');
  private readonly rows = signal<readonly CommentPageView[]>([]);

  protected readonly issueRoute = computed(() =>
    this.auth.role() === 'PROJECT_OWNER' ? '/owner/issues' : '/assignee/issues',
  );

  protected readonly visibleRows = computed(() => {
    const query = this.search().trim().toLowerCase();
    const userId = this.auth.getUserId();
    const projectId = Number(this.selectedProject());
    const issueId = Number(this.selectedIssue());
    const authorId = Number(this.selectedAuthor());
    return this.rows()
      .filter(({ comment, issue, project, author }) => {
        if (this.scope() === 'MINE' && comment.authorId !== userId) return false;
        if (projectId && project?.id !== projectId) return false;
        if (issueId && comment.issueId !== issueId) return false;
        if (authorId && comment.authorId !== authorId) return false;
        return (
          !query ||
          [comment.body, issue?.summary, project?.name, author?.name, author?.username].some(
            (value) => value?.toLowerCase().includes(query),
          )
        );
      })
      .sort((left, right) => {
        const difference = Date.parse(right.comment.createdAt) - Date.parse(left.comment.createdAt);
        return this.sort() === 'NEWEST' ? difference : -difference;
      });
  });

  protected readonly total = computed(() => this.rows().length);

  protected readonly projectOptions = computed(() => {
    const projects = new Map<number, ProjectResponse>();
    this.rows().forEach((row) => {
      if (row.project) projects.set(row.project.id, row.project);
    });
    return [...projects.values()].sort((a, b) => a.name.localeCompare(b.name));
  });

  protected readonly issueOptions = computed(() => {
    const projectId = Number(this.selectedProject());
    const issues = new Map<number, IssueResponse>();
    this.rows().forEach((row) => {
      if (row.issue && (!projectId || row.project?.id === projectId)) {
        issues.set(row.issue.id, row.issue);
      }
    });
    return [...issues.values()].sort((a, b) => a.summary.localeCompare(b.summary));
  });

  protected readonly authorOptions = computed(() => {
    const authors = new Map<number, UserResponse>();
    this.rows().forEach((row) => {
      if (row.author) authors.set(row.author.id, row.author);
    });
    return [...authors.values()].sort((a, b) => a.name.localeCompare(b.name));
  });

  protected readonly filtersActive = computed(
    () =>
      this.search().trim() !== '' ||
      this.scope() !== 'ALL' ||
      this.selectedProject() !== '' ||
      this.selectedIssue() !== '' ||
      this.selectedAuthor() !== '' ||
      this.sort() !== 'NEWEST',
  );

  ngOnInit(): void {
    this.load();
  }

  protected changeProject(value: string): void {
    this.selectedProject.set(value);
    this.selectedIssue.set('');
  }

  protected clearFilters(): void {
    this.search.set('');
    this.scope.set('ALL');
    this.selectedProject.set('');
    this.selectedIssue.set('');
    this.selectedAuthor.set('');
    this.sort.set('NEWEST');
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    forkJoin({
      comments: this.comments.getMyComments(),
      issues: this.issues.getAllIssues(),
      projects: this.projects.getAllProjects(),
      users: this.directory.list(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ comments, issues, projects, users }) => {
          const issueIndex = new Map(issues.map((issue) => [issue.id, issue]));
          const projectIndex = new Map(projects.map((project) => [project.id, project]));
          const userIndex = new Map(users.map((user) => [user.id, user]));
          this.rows.set(
            comments.map((comment) => {
              const issue = issueIndex.get(comment.issueId) ?? null;
              return {
                comment,
                issue,
                project: issue ? (projectIndex.get(issue.projectId) ?? null) : null,
                author: userIndex.get(comment.authorId) ?? null,
              };
            }),
          );
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loadError.set(toUserMessage(error, 'Your comments could not be loaded.'));
          this.loading.set(false);
        },
      });
  }
}
