import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { CommentRequest, CommentResponse } from '../models/comment.model';

/**
 * Wraps `/api/comments` on the gateway. The comment service itself is the
 * authority on who may author a comment: only the issue's assignee or the
 * owner of the issue's project, otherwise 403.
 */
@Injectable({ providedIn: 'root' })
export class CommentService {
  private readonly baseUrl = `${environment.apiUrl}/comments`;

  constructor(private readonly http: HttpClient) {}

  /** Returned oldest-first by `findByIssueIdOrderByCreatedAtAsc`. */
  getCommentsForIssue(issueId: number): Observable<CommentResponse[]> {
    return this.http.get<CommentResponse[]>(`${this.baseUrl}/issue/${issueId}`);
  }

  /** Relevant comments for the authenticated user's assigned or owned issues, newest first. */
  getMyComments(): Observable<CommentResponse[]> {
    return this.http.get<CommentResponse[]>(`${this.baseUrl}/mine`);
  }

  getCommentById(id: number): Observable<CommentResponse> {
    return this.http.get<CommentResponse>(`${this.baseUrl}/${id}`);
  }

  createComment(request: CommentRequest): Observable<CommentResponse> {
    return this.http.post<CommentResponse>(this.baseUrl, request);
  }

  updateComment(id: number, request: CommentRequest): Observable<CommentResponse> {
    return this.http.put<CommentResponse>(`${this.baseUrl}/${id}`, request);
  }

  deleteComment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
