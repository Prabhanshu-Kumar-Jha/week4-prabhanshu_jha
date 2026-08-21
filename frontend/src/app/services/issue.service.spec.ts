import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { IssueResponse } from '../models/issue.model';
import { IssueService, toRequest } from './issue.service';

const issue: IssueResponse = {
  id: 12,
  summary: 'Board columns overflow on mobile',
  description: 'Horizontal scroll appears below 400px',
  projectId: 3,
  assigneeId: 5,
  priority: 'HIGH',
  status: 'IN_PROGRESS',
  createdAt: '2026-08-01T09:00:00',
  updatedAt: '2026-08-05T11:30:00',
};

describe('IssueService', () => {
  let service: IssueService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(IssueService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('reads the issues of a project from the gateway path', () => {
    let received: IssueResponse[] | undefined;
    service.getIssuesByProject(3).subscribe((issues) => (received = issues));

    const request = http.expectOne('/api/issues/project/3');
    expect(request.request.method).toBe('GET');
    request.flush([issue]);

    expect(received).toHaveLength(1);
    expect(received?.[0].summary).toBe('Board columns overflow on mobile');
  });

  it('propagates a 404 so the caller can show its own message', () => {
    let error: HttpErrorResponse | undefined;
    service.getIssueById(999).subscribe({ error: (e: HttpErrorResponse) => (error = e) });

    http
      .expectOne('/api/issues/999')
      .flush(
        { status: 404, message: 'Issue 999 not found' },
        { status: 404, statusText: 'Not Found' },
      );

    expect(error?.status).toBe(404);
    expect((error?.error as { message: string }).message).toBe('Issue 999 not found');
  });

  it('sends the whole issue when only the status changes, so no field is blanked', () => {
    service.updateIssueStatus(issue, 'RESOLVED').subscribe();

    const request = http.expectOne('/api/issues/12');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      summary: issue.summary,
      description: issue.description,
      projectId: issue.projectId,
      assigneeId: issue.assigneeId,
      priority: issue.priority,
      status: 'RESOLVED',
    });
    request.flush({ ...issue, status: 'RESOLVED' });
  });

  it('encodes the username in the assignee-by-username path', () => {
    service.getIssuesByAssigneeUsername('alex a').subscribe();
    http.expectOne('/api/issues/assignee/username/alex%20a').flush([]);
  });
});

describe('toRequest', () => {
  it('keeps every field the backend expects on a PUT', () => {
    expect(toRequest(issue)).toEqual({
      summary: issue.summary,
      description: issue.description,
      projectId: issue.projectId,
      assigneeId: issue.assigneeId,
      priority: issue.priority,
      status: issue.status,
    });
  });

  it('preserves a null assignee instead of dropping the key', () => {
    expect(toRequest({ ...issue, assigneeId: null }).assigneeId).toBeNull();
  });
});
