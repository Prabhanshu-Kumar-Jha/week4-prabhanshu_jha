import { Component, EventEmitter, Output, input, signal } from '@angular/core';

import { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../../../core/constants/app.constants';
import { EMPTY_FILTERS, IssueFilterCriteria } from '../../../core/utils/issue-filter';
import { IssuePriority, IssueStatus } from '../../../models/issue.model';
import { UserResponse } from '../../../models/user.model';

/**
 * Search and filter controls above a board. Holds the draft criteria and emits
 * the whole set on every change; the owning dashboard decides what to do.
 */
@Component({
  selector: 'app-issue-filter-bar',
  standalone: false,
  templateUrl: './issue-filter-bar.html',
  styleUrl: './issue-filter-bar.css',
})
export class IssueFilterBar {
  /** When empty the assignee control is hidden (an assignee only sees their own work). */
  readonly assignees = input<readonly UserResponse[]>([]);
  readonly resultCount = input<number>(0);
  readonly totalCount = input<number>(0);

  @Output() readonly criteriaChange = new EventEmitter<IssueFilterCriteria>();

  protected readonly priorities = ISSUE_PRIORITIES;
  protected readonly statuses = ISSUE_STATUSES;
  protected readonly criteria = signal<IssueFilterCriteria>({ ...EMPTY_FILTERS });

  protected onSearch(value: string): void {
    this.update({ search: value });
  }

  protected onAssignee(value: string): void {
    this.update({ assigneeId: value === '' ? null : Number(value) });
  }

  protected onPriority(value: string): void {
    this.update({ priority: value === '' ? null : (value as IssuePriority) });
  }

  protected onStatus(value: string): void {
    this.update({ status: value === '' ? null : (value as IssueStatus) });
  }

  protected reset(): void {
    this.criteria.set({ ...EMPTY_FILTERS });
    this.criteriaChange.emit(this.criteria());
  }

  private update(patch: Partial<IssueFilterCriteria>): void {
    this.criteria.update((current) => ({ ...current, ...patch }));
    this.criteriaChange.emit(this.criteria());
  }
}
