/**
 * Mirrors user-service DTOs.
 * Source of truth: user-service/src/main/java/com/deloitte/dto/UserResponse.java
 *                  user-service/src/main/java/com/deloitte/entity/Role.java
 */

/** `com.deloitte.entity.Role` */
export type UserRole = 'PROJECT_OWNER' | 'ASSIGNEE';

/** `com.deloitte.dto.UserResponse` */
export interface UserResponse {
  id: number;
  name: string;
  username: string;
  email: string;
  /** Nullable in the database (`profile_image VARCHAR(500)`). */
  profileImage: string | null;
  role: UserRole;
}

/**
 * `com.deloitte.dto.SignupRequest` — also the body accepted by `PUT /api/users/{id}`.
 * `password` is optional on update only; the service ignores blank passwords there.
 */
export interface SignupRequest {
  name: string;
  username: string;
  email: string;
  password: string;
  profileImage: string | null;
  role: UserRole;
}

/** `com.deloitte.dto.IssueSummaryResponse` returned by `/api/users/{id}/issues`. */
export interface IssueSummaryResponse {
  id: number;
  summary: string;
  projectId: number;
  assigneeId: number | null;
  priority: string;
  status: string;
}
