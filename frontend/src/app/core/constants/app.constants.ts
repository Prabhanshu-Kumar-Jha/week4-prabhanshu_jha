import { IssuePriority, IssueStatus } from '../../models/issue.model';
import { UserRole } from '../../models/user.model';

/** Describes one selectable enum value together with its display metadata. */
export interface EnumOption<T extends string> {
  value: T;
  label: string;
  /** Short text used where the full label does not fit. */
  shortLabel?: string;
}

export const USER_ROLES: readonly EnumOption<UserRole>[] = [
  { value: 'PROJECT_OWNER', label: 'Project Owner' },
  { value: 'ASSIGNEE', label: 'Assignee' },
] as const;

/**
 * The five values of `com.deloitte.entity.IssueStatus`, in workflow order.
 * The case study speaks of "To Do / Development / Testing / Completed"; the
 * backend enum is the contract, so those stages are surfaced as labels over the
 * real values instead of inventing new ones.
 */
export const ISSUE_STATUSES: readonly EnumOption<IssueStatus>[] = [
  { value: 'OPEN', label: 'To Do', shortLabel: 'To Do' },
  { value: 'IN_PROGRESS', label: 'In Progress', shortLabel: 'In Progress' },
  { value: 'BLOCKED', label: 'Blocked', shortLabel: 'Blocked' },
  { value: 'RESOLVED', label: 'Resolved', shortLabel: 'Resolved' },
  { value: 'CLOSED', label: 'Closed', shortLabel: 'Closed' },
] as const;

export const ISSUE_PRIORITIES: readonly EnumOption<IssuePriority>[] = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
] as const;

/** Ordering helper for "most urgent first" sorts. */
export const PRIORITY_WEIGHT: Readonly<Record<IssuePriority, number>> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

export function statusLabel(status: IssueStatus | string | null | undefined): string {
  return ISSUE_STATUSES.find((s) => s.value === status)?.label ?? humanise(status);
}

export function priorityLabel(priority: IssuePriority | string | null | undefined): string {
  return ISSUE_PRIORITIES.find((p) => p.value === priority)?.label ?? humanise(priority);
}

export function roleLabel(role: UserRole | string | null | undefined): string {
  return USER_ROLES.find((r) => r.value === role)?.label ?? humanise(role);
}

/** `IN_PROGRESS` -> `In progress`; used as a fallback for unmapped enum values. */
export function humanise(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const spaced = value.replace(/_/g, ' ').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Route paths kept in one place so redirects and guards cannot drift apart. */
export const ROUTES = {
  login: '/login',
  signup: '/signup',
  unauthorized: '/unauthorized',
  ownerDashboard: '/owner/dashboard',
  assigneeDashboard: '/assignee/dashboard',
} as const;

/** Landing route for a freshly authenticated user. */
export function dashboardRouteFor(role: UserRole | null | undefined): string {
  return role === 'PROJECT_OWNER' ? ROUTES.ownerDashboard : ROUTES.assigneeDashboard;
}
