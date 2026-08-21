import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { ProjectIssueSummary, ProjectRequest, ProjectResponse } from '../models/project.model';

/**
 * Wraps `/api/projects` on the gateway. Every non-GET call requires the
 * PROJECT_OWNER role — the gateway rejects the others with 403.
 */
@Injectable({ providedIn: 'root' })
export class ProjectService {
  private readonly baseUrl = `${environment.apiUrl}/projects`;

  constructor(private readonly http: HttpClient) {}

  createProject(request: ProjectRequest): Observable<ProjectResponse> {
    return this.http.post<ProjectResponse>(this.baseUrl, request);
  }

  getAllProjects(): Observable<ProjectResponse[]> {
    return this.http.get<ProjectResponse[]>(this.baseUrl);
  }

  getProjectById(id: number): Observable<ProjectResponse> {
    return this.http.get<ProjectResponse>(`${this.baseUrl}/${id}`);
  }

  /** 404 when the user does not exist, 400 when they are not a PROJECT_OWNER. */
  getProjectsByOwner(ownerId: number): Observable<ProjectResponse[]> {
    return this.http.get<ProjectResponse[]>(`${this.baseUrl}/owner/${ownerId}`);
  }

  updateProject(id: number, request: ProjectRequest): Observable<ProjectResponse> {
    return this.http.put<ProjectResponse>(`${this.baseUrl}/${id}`, request);
  }

  deleteProject(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  /** Trimmed issue projection; boards use `IssueService.getIssuesByProject` instead. */
  getProjectIssues(id: number): Observable<ProjectIssueSummary[]> {
    return this.http.get<ProjectIssueSummary[]>(`${this.baseUrl}/${id}/issues`);
  }

  getProjectIssuesByName(name: string): Observable<ProjectIssueSummary[]> {
    return this.http.get<ProjectIssueSummary[]>(
      `${this.baseUrl}/name/${encodeURIComponent(name)}/issues`,
    );
  }
}
