import { IssuePriority, IssueResponse, IssueStatus, IssueView } from '../../models/issue.model';
import { EMPTY_FILTERS, filterIssueViews, hasActiveFilters } from './issue-filter';

function view(
  id: number,
  summary: string,
  description: string | null,
  assigneeId: number | null,
  priority: IssuePriority,
  status: IssueStatus,
): IssueView {
  const issue: IssueResponse = {
    id,
    summary,
    description,
    projectId: 1,
    assigneeId,
    priority,
    status,
    createdAt: '2026-08-01T09:00:00',
    updatedAt: '2026-08-02T09:00:00',
  };
  return { issue, project: null, assignee: null };
}

const views: IssueView[] = [
  view(1, 'Login page rejects valid users', 'Happens after the JWT expires', 2, 'CRITICAL', 'OPEN'),
  view(
    2,
    'Board columns overflow on mobile',
    'Horizontal scroll appears',
    3,
    'MEDIUM',
    'IN_PROGRESS',
  ),
  view(3, 'Add audit logging', null, null, 'LOW', 'OPEN'),
  view(4, 'Comment timestamps show UTC', 'Should render local time', 2, 'HIGH', 'RESOLVED'),
];

describe('filterIssueViews', () => {
  it('returns everything when no criteria are set', () => {
    expect(filterIssueViews(views, EMPTY_FILTERS)).toHaveLength(4);
  });

  it('matches the search term against the summary, case-insensitively', () => {
    const result = filterIssueViews(views, { ...EMPTY_FILTERS, search: 'LOGIN' });
    expect(result.map((v) => v.issue.id)).toEqual([1]);
  });

  it('matches the search term against the description too', () => {
    const result = filterIssueViews(views, { ...EMPTY_FILTERS, search: 'local time' });
    expect(result.map((v) => v.issue.id)).toEqual([4]);
  });

  it('ignores surrounding whitespace in the search term', () => {
    expect(filterIssueViews(views, { ...EMPTY_FILTERS, search: '   ' })).toHaveLength(4);
  });

  it('filters by assignee', () => {
    const result = filterIssueViews(views, { ...EMPTY_FILTERS, assigneeId: 2 });
    expect(result.map((v) => v.issue.id)).toEqual([1, 4]);
  });

  it('treats assignee id 0 as "unassigned only"', () => {
    const result = filterIssueViews(views, { ...EMPTY_FILTERS, assigneeId: 0 });
    expect(result.map((v) => v.issue.id)).toEqual([3]);
  });

  it('filters by priority', () => {
    const result = filterIssueViews(views, { ...EMPTY_FILTERS, priority: 'LOW' });
    expect(result.map((v) => v.issue.id)).toEqual([3]);
  });

  it('filters by status', () => {
    const result = filterIssueViews(views, { ...EMPTY_FILTERS, status: 'OPEN' });
    expect(result.map((v) => v.issue.id)).toEqual([1, 3]);
  });

  it('combines every criterion with AND', () => {
    const result = filterIssueViews(views, {
      search: 'e',
      assigneeId: 2,
      priority: 'CRITICAL',
      status: 'OPEN',
    });
    expect(result.map((v) => v.issue.id)).toEqual([1]);
  });

  it('returns nothing when combined criteria exclude each other', () => {
    const result = filterIssueViews(views, {
      ...EMPTY_FILTERS,
      priority: 'LOW',
      status: 'RESOLVED',
    });
    expect(result).toHaveLength(0);
  });
});

describe('hasActiveFilters', () => {
  it('is false for the empty criteria', () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
  });

  it('is false when the search box holds only spaces', () => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, search: '  ' })).toBe(false);
  });

  it('is true once any criterion is set', () => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, status: 'CLOSED' })).toBe(true);
  });
});
