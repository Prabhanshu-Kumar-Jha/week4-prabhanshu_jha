import { IssuePriority, IssueStatus } from '../../models/issue.model';
import {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  humanise,
  priorityLabel,
  roleLabel,
  statusLabel,
} from './app.constants';

describe('enum metadata', () => {
  it('covers exactly the five IssueStatus values the backend declares', () => {
    const expected: IssueStatus[] = ['OPEN', 'IN_PROGRESS', 'BLOCKED', 'RESOLVED', 'CLOSED'];
    expect(ISSUE_STATUSES.map((s) => s.value)).toEqual(expected);
  });

  it('covers exactly the four IssuePriority values the backend declares', () => {
    const expected: IssuePriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    expect(ISSUE_PRIORITIES.map((p) => p.value)).toEqual(expected);
  });
});

describe('label helpers', () => {
  it('maps OPEN to the case study wording', () => {
    expect(statusLabel('OPEN')).toBe('To Do');
  });

  it('maps priorities to title case', () => {
    expect(priorityLabel('CRITICAL')).toBe('Critical');
  });

  it('maps roles to readable names', () => {
    expect(roleLabel('PROJECT_OWNER')).toBe('Project Owner');
  });

  it('falls back to humanised text for a value it does not know', () => {
    expect(statusLabel('SOMETHING_NEW')).toBe('Something new');
  });

  it('renders an em dash for a missing value', () => {
    expect(humanise(null)).toBe('—');
  });
});
