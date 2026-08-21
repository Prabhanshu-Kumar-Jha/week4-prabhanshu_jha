import { IssuePriority, IssueStatus, IssueView } from '../../models/issue.model';

/**
 * View-level filters applied in the browser. The case study asks for search and
 * filtering over the issues already on screen, and the backend exposes no query
 * parameters for it, so this is deliberately client-side.
 */
export interface IssueFilterCriteria {
  /** Matched case-insensitively against summary and description. */
  search: string;
  /** `null` means "any assignee"; `0` means "unassigned only". */
  assigneeId: number | null;
  priority: IssuePriority | null;
  status: IssueStatus | null;
}

export const EMPTY_FILTERS: IssueFilterCriteria = {
  search: '',
  assigneeId: null,
  priority: null,
  status: null,
};

/** True when nothing is being narrowed down, used to pick the right empty state. */
export function hasActiveFilters(criteria: IssueFilterCriteria): boolean {
  return (
    criteria.search.trim().length > 0 ||
    criteria.assigneeId !== null ||
    criteria.priority !== null ||
    criteria.status !== null
  );
}

/** Applies every supplied criterion; all of them must match (logical AND). */
export function filterIssueViews(
  views: readonly IssueView[],
  criteria: IssueFilterCriteria,
): IssueView[] {
  const term = criteria.search.trim().toLowerCase();

  return views.filter(({ issue }) => {
    if (term.length > 0) {
      const haystack = `${issue.summary} ${issue.description ?? ''}`.toLowerCase();
      if (!haystack.includes(term)) {
        return false;
      }
    }
    if (criteria.assigneeId !== null) {
      const wantsUnassigned = criteria.assigneeId === 0;
      const matches = wantsUnassigned
        ? issue.assigneeId === null || issue.assigneeId === undefined
        : issue.assigneeId === criteria.assigneeId;
      if (!matches) {
        return false;
      }
    }
    if (criteria.priority !== null && issue.priority !== criteria.priority) {
      return false;
    }
    if (criteria.status !== null && issue.status !== criteria.status) {
      return false;
    }
    return true;
  });
}
