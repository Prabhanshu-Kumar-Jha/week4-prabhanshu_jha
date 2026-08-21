import { Component, input } from '@angular/core';

import { IssueView } from '../../../models/issue.model';

/** One issue tile on the board. Purely presentational. */
@Component({
  selector: 'app-issue-card',
  standalone: false,
  templateUrl: './issue-card.html',
  styleUrl: './issue-card.css',
})
export class IssueCard {
  readonly view = input.required<IssueView>();
  /** Route prefix for the detail screen, e.g. `/owner/issues`. */
  readonly detailRoute = input.required<string>();
}
