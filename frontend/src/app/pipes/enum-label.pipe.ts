import { Pipe, PipeTransform } from '@angular/core';

import { priorityLabel, roleLabel, statusLabel } from '../core/constants/app.constants';

/** `OPEN | statusLabel` -> `To Do`. */
@Pipe({ name: 'statusLabel', standalone: false, pure: true })
export class StatusLabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return statusLabel(value);
  }
}

/** `CRITICAL | priorityLabel` -> `Critical`. */
@Pipe({ name: 'priorityLabel', standalone: false, pure: true })
export class PriorityLabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return priorityLabel(value);
  }
}

/** `PROJECT_OWNER | roleLabel` -> `Project Owner`. */
@Pipe({ name: 'roleLabel', standalone: false, pure: true })
export class RoleLabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return roleLabel(value);
  }
}
