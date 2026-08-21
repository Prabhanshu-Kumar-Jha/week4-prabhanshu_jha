/**
 * Mirrors project-service DTOs.
 * Source of truth: project-service/src/main/java/com/deloitte/dto/ProjectRequest.java
 *                  project-service/src/main/java/com/deloitte/dto/ProjectResponse.java
 */

/** `com.deloitte.dto.ProjectResponse`. Dates are ISO local dates (`yyyy-MM-dd`). */
export interface ProjectResponse {
  id: number;
  name: string;
  description: string | null;
  ownerId: number;
  startDate: string;
  endDate: string | null;
}

/** `com.deloitte.dto.ProjectRequest`. `ownerId` must identify a PROJECT_OWNER user. */
export interface ProjectRequest {
  name: string;
  description: string | null;
  ownerId: number;
  startDate: string;
  endDate: string | null;
}

/**
 * `com.deloitte.dto.IssueResponse` of project-service — the trimmed projection
 * returned by `/api/projects/{id}/issues`, not the full issue-service payload.
 */
export interface ProjectIssueSummary {
  id: number;
  summary: string;
  projectId: number;
  assigneeId: number | null;
  priority: string;
  status: string;
}
