import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { IssueRequest, IssueResponse, IssueStatus } from '../models/issue.model';

/**
 * Wraps `/api/issues` on the gateway. Creation and deletion require the
 * PROJECT_OWNER role; both roles may read and update.
 */
@Injectable({ providedIn: 'root' })
export class IssueService {
  private readonly baseUrl = `${environment.apiUrl}/issues`;

  constructor(private readonly http: HttpClient) {}

  createIssue(request: IssueRequest): Observable<IssueResponse> {
    return this.http.post<IssueResponse>(this.baseUrl, request);
  }

  getAllIssues(): Observable<IssueResponse[]> {
    return this.http.get<IssueResponse[]>(this.baseUrl);
  }

  getIssueById(id: number): Observable<IssueResponse> {
    return this.http.get<IssueResponse>(`${this.baseUrl}/${id}`);
  }

  getIssuesByProject(projectId: number): Observable<IssueResponse[]> {
    return this.http.get<IssueResponse[]>(`${this.baseUrl}/project/${projectId}`);
  }

  getIssuesByOwner(ownerId: number): Observable<IssueResponse[]> {
    return this.http.get<IssueResponse[]>(`${this.baseUrl}/owner/${ownerId}`);
  }

  getIssuesByAssignee(assigneeId: number): Observable<IssueResponse[]> {
    return this.http.get<IssueResponse[]>(`${this.baseUrl}/assignee/${assigneeId}`);
  }

  getIssuesByAssigneeUsername(username: string): Observable<IssueResponse[]> {
    return this.http.get<IssueResponse[]>(
      `${this.baseUrl}/assignee/username/${encodeURIComponent(username)}`,
    );
  }

  /**
   * Full replacement — the backend overwrites summary, description, project,
   * assignee and priority from the body on every call.
   */
  updateIssue(id: number, request: IssueRequest): Observable<IssueResponse> {
    return this.http.put<IssueResponse>(`${this.baseUrl}/${id}`, request);
  }

  /**
   * There is no status-only endpoint, so a status change is a full `PUT` built
   * from the issue as the server last returned it.
   */
  updateIssueStatus(issue: IssueResponse, status: IssueStatus): Observable<IssueResponse> {
    return this.updateIssue(issue.id, { ...toRequest(issue), status });
  }

  deleteIssue(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}

/** Projects a server response back onto the request shape without losing fields. */
export function toRequest(issue: IssueResponse): IssueRequest {
  return {
    summary: issue.summary,
    description: issue.description,
    projectId: issue.projectId,
    assigneeId: issue.assigneeId!,
    priority: issue.priority,
    status: issue.status,
  };
}
