import { ProjectResponse } from './project.model';
import { UserResponse } from './user.model';

/**
 * Mirrors issue-service DTOs.
 * Source of truth: issue-service/src/main/java/com/deloitte/dto/IssueRequest.java
 *                  issue-service/src/main/java/com/deloitte/dto/IssueResponse.java
 *                  issue-service/src/main/java/com/deloitte/entity/IssuePriority.java
 *                  issue-service/src/main/java/com/deloitte/entity/IssueStatus.java
 */

/** `com.deloitte.entity.IssuePriority` */
export type IssuePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

/** `com.deloitte.entity.IssueStatus` */
export type IssueStatus = 'OPEN' | 'IN_PROGRESS' | 'BLOCKED' | 'RESOLVED' | 'CLOSED';

/** `com.deloitte.dto.IssueResponse`. Timestamps are ISO local date-times. */
export interface IssueResponse {
  id: number;
  summary: string;
  description: string | null;
  projectId: number;
  assigneeId: number | null;
  priority: IssuePriority;
  status: IssueStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * `com.deloitte.dto.IssueRequest`. The backend replaces every mapped column on
 * `PUT /api/issues/{id}`, so a partial payload silently blanks fields — always
 * build it from the current issue.
 */
export interface IssueRequest {
  summary: string;
  description: string | null;
  projectId: number;
  assigneeId: number | null;
  priority: IssuePriority;
  status: IssueStatus;
}

/**
 * Presentation-only projection: an issue joined with the project and assignee
 * it points at, so boards and cards do not have to resolve ids themselves.
 */
export interface IssueView {
  issue: IssueResponse;
  project: ProjectResponse | null;
  assignee: UserResponse | null;
}
