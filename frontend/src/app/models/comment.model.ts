import { UserResponse } from './user.model';

/**
 * Mirrors comment-service DTOs.
 * Source of truth: comment-service/src/main/java/com/deloitte/dto/CommentRequest.java
 *                  comment-service/src/main/java/com/deloitte/dto/CommentResponse.java
 */

/** Maximum body length enforced by `@Size(max = 2000)` on `CommentRequest.body`. */
export const COMMENT_MAX_LENGTH = 2000;

/** `com.deloitte.dto.CommentResponse`. */
export interface CommentResponse {
  id: number;
  issueId: number;
  authorId: number;
  body: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * `com.deloitte.dto.CommentRequest`. The service rejects (403) any author that
 * is neither the issue's assignee nor the owner of the issue's project.
 */
export interface CommentRequest {
  issueId: number;
  authorId: number;
  body: string;
}

/** Presentation-only projection: a comment joined with its resolved author. */
export interface CommentView {
  comment: CommentResponse;
  author: UserResponse | null;
  /** True when the signed-in user authored this comment. */
  own: boolean;
}
