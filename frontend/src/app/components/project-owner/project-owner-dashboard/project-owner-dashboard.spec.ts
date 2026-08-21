import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule, provideRouter } from '@angular/router';

import { AuthSession } from '../../../models/auth.model';
import { IssueResponse } from '../../../models/issue.model';
import { ProjectResponse } from '../../../models/project.model';
import { UserResponse } from '../../../models/user.model';
import { AuthService } from '../../../services/auth.service';
import { AppDatePipe } from '../../../pipes/app-date.pipe';
import { PriorityLabelPipe, RoleLabelPipe, StatusLabelPipe } from '../../../pipes/enum-label.pipe';
import { IssueBoard } from '../../shared/issue-board/issue-board';
import { IssueCard } from '../../shared/issue-card/issue-card';
import { IssueFilterBar } from '../../shared/issue-filter-bar/issue-filter-bar';
import { Alert, Avatar, EmptyState, Loading } from '../../shared/ui/ui-primitives';
import { NoProjects } from '../no-projects/no-projects';
import { ProjectOwnerDashboard } from './project-owner-dashboard';

const owner: UserResponse = {
  id: 1,
  name: 'Priya Owner',
  username: 'owner',
  email: 'owner@deloitte.local',
  profileImage: null,
  role: 'PROJECT_OWNER',
};

const session: AuthSession = {
  token: 'a.b.c',
  userId: 1,
  role: 'PROJECT_OWNER',
  expiresAt: Date.now() + 3_600_000,
  user: owner,
};

class AuthStub {
  getUserId(): number {
    return 1;
  }
  getSession(): AuthSession {
    return session;
  }
  getCurrentUser(): UserResponse {
    return owner;
  }
  currentUser = () => owner;
  role = () => 'PROJECT_OWNER' as const;
}

const users: UserResponse[] = [
  owner,
  {
    id: 2,
    name: 'Arun Assignee',
    username: 'arun',
    email: 'arun@deloitte.local',
    profileImage: null,
    role: 'ASSIGNEE',
  },
  {
    id: 3,
    name: 'Meera Dev',
    username: 'meera',
    email: 'meera@deloitte.local',
    profileImage: null,
    role: 'ASSIGNEE',
  },
];

const projects: ProjectResponse[] = [
  {
    id: 10,
    name: 'ITS V3',
    description: 'Rollout',
    ownerId: 1,
    startDate: '2026-08-01',
    endDate: '2026-10-30',
  },
  {
    id: 11,
    name: 'Payments',
    description: null,
    ownerId: 1,
    startDate: '2026-09-01',
    endDate: null,
  },
];

function issue(
  id: number,
  summary: string,
  status: IssueResponse['status'],
  priority: IssueResponse['priority'],
  assigneeId: number | null,
): IssueResponse {
  return {
    id,
    summary,
    description: `Description for ${summary}`,
    projectId: 10,
    assigneeId,
    priority,
    status,
    createdAt: '2026-08-01T09:00:00',
    updatedAt: '2026-08-02T09:00:00',
  };
}

const issues: IssueResponse[] = [
  issue(1, 'Login page rejects valid users', 'OPEN', 'CRITICAL', 2),
  issue(2, 'Board columns overflow on mobile', 'IN_PROGRESS', 'MEDIUM', 3),
  issue(3, 'Add audit logging', 'OPEN', 'LOW', null),
  issue(4, 'Comment timestamps show UTC', 'RESOLVED', 'HIGH', 2),
];

describe('ProjectOwnerDashboard', () => {
  let fixture: ComponentFixture<ProjectOwnerDashboard>;
  let http: HttpTestingController;

  async function setUp(projectList: ProjectResponse[], issueList: IssueResponse[]): Promise<void> {
    await TestBed.configureTestingModule({
      declarations: [
        ProjectOwnerDashboard,
        NoProjects,
        IssueBoard,
        IssueCard,
        IssueFilterBar,
        Alert,
        Avatar,
        EmptyState,
        Loading,
        AppDatePipe,
        PriorityLabelPipe,
        RoleLabelPipe,
        StatusLabelPipe,
      ],
      imports: [RouterModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: new AuthStub() },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectOwnerDashboard);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http.expectOne('/api/projects/owner/1').flush(projectList);
    http.expectOne('/api/users').flush(users);
    http.expectOne('/api/issues/owner/1').flush(issueList);
    if (projectList.length > 0) {
      http.expectOne(`/api/issues/project/${projectList[0].id}`).flush(issueList);
    }
    fixture.detectChanges();
  }

  afterEach(() => http.verify());

  function text(): string {
    return fixture.nativeElement.textContent as string;
  }

  function cards(): HTMLElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('app-issue-card'));
  }

  function setFilter(id: string, value: string): void {
    const control = fixture.nativeElement.querySelector(`#${id}`) as
      HTMLInputElement | HTMLSelectElement;
    control.value = value;
    control.dispatchEvent(new Event(control.tagName === 'SELECT' ? 'change' : 'input'));
    fixture.detectChanges();
  }

  it('selects the first project by default and renders its board', async () => {
    await setUp(projects, issues);

    const select = fixture.nativeElement.querySelector('#project-select') as HTMLSelectElement;
    expect(select.value).toBe('10');
    expect(cards()).toHaveLength(4);
    expect(text()).toContain('ITS V3');
  });

  it('renders one column per backend status, with readable labels', async () => {
    await setUp(projects, issues);

    const columns = fixture.nativeElement.querySelectorAll('.column');
    expect(columns).toHaveLength(5);
    expect(text()).toContain('To Do');
    expect(text()).toContain('In Progress');
    expect(text()).toContain('Blocked');
    expect(text()).toContain('Resolved');
    expect(text()).toContain('Closed');
  });

  it('shows the assignee name on a card and "Unassigned" where there is none', async () => {
    await setUp(projects, issues);

    expect(text()).toContain('Arun Assignee');
    expect(text()).toContain('Unassigned');
  });

  it('reports headline statistics for the owner', async () => {
    await setUp(projects, issues);

    const values = Array.from(fixture.nativeElement.querySelectorAll('.stat-value')).map(
      (element) => (element as HTMLElement).textContent,
    );
    // projects, issues owned, issues in project, still to do, unassigned
    expect(values).toEqual(['2', '4', '4', '2', '1']);
  });

  it('narrows the board by search text', async () => {
    await setUp(projects, issues);

    setFilter('filter-search', 'overflow');

    expect(cards()).toHaveLength(1);
    expect(text()).toContain('Board columns overflow on mobile');
  });

  it('combines the assignee and priority filters', async () => {
    await setUp(projects, issues);

    setFilter('filter-assignee', '2');
    setFilter('filter-priority', 'CRITICAL');

    expect(cards()).toHaveLength(1);
    expect(text()).toContain('Login page rejects valid users');
  });

  it('explains an empty result rather than looking broken', async () => {
    await setUp(projects, issues);

    setFilter('filter-search', 'nothing matches this');

    expect(cards()).toHaveLength(0);
    expect(text()).toContain('No issues match these filters');
  });

  it('loads the other project when the picker changes', async () => {
    await setUp(projects, issues);

    setFilter('project-select', '11');
    http
      .expectOne('/api/issues/project/11')
      .flush([issue(9, 'Only on Payments', 'BLOCKED', 'HIGH', 3)]);
    fixture.detectChanges();

    expect(cards()).toHaveLength(1);
    expect(text()).toContain('Only on Payments');
  });

  it('shows the no-projects screen when the owner has none', async () => {
    await setUp([], []);

    expect(text()).toContain('You have no projects yet');
    expect(fixture.nativeElement.querySelector('app-issue-board')).toBeNull();
  });

  it('surfaces a load failure with a retry action', async () => {
    await TestBed.configureTestingModule({
      declarations: [
        ProjectOwnerDashboard,
        NoProjects,
        IssueBoard,
        IssueCard,
        IssueFilterBar,
        Alert,
        Avatar,
        EmptyState,
        Loading,
        AppDatePipe,
        PriorityLabelPipe,
        RoleLabelPipe,
        StatusLabelPipe,
      ],
      imports: [RouterModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: new AuthStub() },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectOwnerDashboard);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    // The failing request goes last: forkJoin cancels its siblings the moment
    // one of them errors, and a cancelled request can no longer be flushed.
    http.expectOne('/api/users').flush(users);
    http.expectOne('/api/issues/owner/1').flush([]);
    http
      .expectOne('/api/projects/owner/1')
      .flush({ status: 500, message: 'boom' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(text()).toContain('The server failed while handling the request');
    expect(text()).toContain('Try again');
  });
});
