import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, RouterModule, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { IssueResponse } from '../../../models/issue.model';
import { ProjectResponse } from '../../../models/project.model';
import { UserResponse } from '../../../models/user.model';
import { AppDatePipe } from '../../../pipes/app-date.pipe';
import { PriorityLabelPipe, StatusLabelPipe } from '../../../pipes/enum-label.pipe';
import { AuthService } from '../../../services/auth.service';
import { Alert, Loading } from '../../shared/ui/ui-primitives';
import { AssigneeIssueDetail } from './assignee-issue-detail';

const assignee: UserResponse = {
  id: 2,
  name: 'Arun Assignee',
  username: 'arun',
  email: 'arun@deloitte.local',
  profileImage: null,
  role: 'ASSIGNEE',
};

const issue: IssueResponse = {
  id: 7,
  summary: 'Login page rejects valid users',
  description: 'Happens once the JWT expires',
  projectId: 10,
  assigneeId: 2,
  priority: 'CRITICAL',
  status: 'OPEN',
  createdAt: '2026-08-01T09:00:00',
  updatedAt: '2026-08-02T09:00:00',
};

const project: ProjectResponse = {
  id: 10,
  name: 'ITS V3',
  description: null,
  ownerId: 1,
  startDate: '2026-08-01',
  endDate: null,
};

class AuthStub {
  getUserId(): number {
    return 2;
  }
  getCurrentUser(): UserResponse {
    return assignee;
  }
  currentUser = () => assignee;
  role = () => 'ASSIGNEE' as const;
}

describe('AssigneeIssueDetail', () => {
  let fixture: ComponentFixture<AssigneeIssueDetail>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [
        AssigneeIssueDetail,
        Alert,
        Loading,
        AppDatePipe,
        PriorityLabelPipe,
        StatusLabelPipe,
      ],
      imports: [RouterModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: new AuthStub() },
        { provide: ActivatedRoute, useValue: { paramMap: of(new Map([['id', '7']]) as never) } },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(AssigneeIssueDetail);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http.expectOne('/api/issues/7').flush(issue);
    http.expectOne('/api/projects/10').flush(project);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  function statusSelect(): HTMLSelectElement {
    return fixture.nativeElement.querySelector('#status-select') as HTMLSelectElement;
  }

  function saveButton(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('aside button') as HTMLButtonElement;
  }

  function chooseStatus(value: string): void {
    const select = statusSelect();
    select.value = value;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  it('renders the issue and preselects its current status', () => {
    expect(fixture.nativeElement.textContent).toContain('Login page rejects valid users');
    expect(statusSelect().value).toBe('OPEN');
  });

  it('keeps the save button disabled until the status actually changes', () => {
    expect(saveButton().disabled).toBe(true);

    chooseStatus('IN_PROGRESS');

    expect(saveButton().disabled).toBe(false);
  });

  it('sends the complete IssueRequest so no other field is blanked', () => {
    chooseStatus('IN_PROGRESS');
    saveButton().click();

    const request = http.expectOne('/api/issues/7');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      summary: issue.summary,
      description: issue.description,
      projectId: issue.projectId,
      assigneeId: issue.assigneeId,
      priority: issue.priority,
      status: 'IN_PROGRESS',
    });
    request.flush({ ...issue, status: 'IN_PROGRESS' });
    fixture.detectChanges();

    // Only after the server confirms does the displayed status move on.
    expect(saveButton().disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('In Progress');
  });

  it('reverts the draft and explains a 403 without losing the page', () => {
    chooseStatus('CLOSED');
    saveButton().click();

    http
      .expectOne('/api/issues/7')
      .flush({ status: 403, message: 'Not allowed' }, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Not allowed');
    expect(statusSelect().value).toBe('OPEN');
    expect(fixture.nativeElement.textContent).toContain('Login page rejects valid users');
  });
});
