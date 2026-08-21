import { Component, computed, input } from '@angular/core';

import { ISSUE_STATUSES } from '../../../core/constants/app.constants';
import { IssueStatus, IssueView } from '../../../models/issue.model';

interface BoardColumn {
  status: IssueStatus;
  label: string;
  items: readonly IssueView[];
}

/**
 * Kanban board over the five `IssueStatus` values the backend defines. Columns
 * are derived, never stored, so the board always reflects the loaded issues.
 */
@Component({
  selector: 'app-issue-board',
  standalone: false,
  templateUrl: './issue-board.html',
  styleUrl: './issue-board.css',
})
export class IssueBoard {
  readonly views = input.required<readonly IssueView[]>();
  /** Route prefix passed through to each card. */
  readonly detailRoute = input.required<string>();

  protected readonly columns = computed<readonly BoardColumn[]>(() => {
    const views = this.views();
    return ISSUE_STATUSES.map((status) => ({
      status: status.value,
      label: status.label,
      items: views.filter((view) => view.issue.status === status.value),
    }));
  });
}
