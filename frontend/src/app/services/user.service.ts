import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../environments/environment';
import { IssueSummaryResponse, SignupRequest, UserResponse } from '../models/user.model';

/** Wraps `/api/users` on the gateway. */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly baseUrl = `${environment.apiUrl}/users`;

  constructor(private readonly http: HttpClient) {}

  getAllUsers(): Observable<UserResponse[]> {
    return this.http.get<UserResponse[]>(this.baseUrl);
  }

  getUserById(id: number): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.baseUrl}/${id}`);
  }

  getUserByUsername(username: string): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.baseUrl}/username/${encodeURIComponent(username)}`);
  }

  /** `PUT /api/users/{id}` takes the same body as signup; a blank password is ignored. */
  updateUser(id: number, request: SignupRequest): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.baseUrl}/${id}`, request);
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  getUserIssues(id: number): Observable<IssueSummaryResponse[]> {
    return this.http.get<IssueSummaryResponse[]>(`${this.baseUrl}/${id}/issues`);
  }

  getUserIssuesByUsername(username: string): Observable<IssueSummaryResponse[]> {
    return this.http.get<IssueSummaryResponse[]>(
      `${this.baseUrl}/username/${encodeURIComponent(username)}/issues`,
    );
  }

  /**
   * Candidates for the assignee pickers. The backend has no role filter, so the
   * full list is narrowed here.
   */
  getAssignees(): Observable<UserResponse[]> {
    return this.getAllUsers().pipe(
      map((users) => users.filter((user) => user.role === 'ASSIGNEE')),
    );
  }
}
