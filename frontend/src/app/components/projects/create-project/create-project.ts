import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { ROUTES } from '../../../core/constants/app.constants';
import { toUserMessage } from '../../../core/utils/error.util';
import {
  dateRangeValidator,
  notBeforeToday,
  trimmedRequired,
} from '../../../core/utils/validators';
import { ProjectRequest } from '../../../models/project.model';
import { AuthService } from '../../../services/auth.service';
import { ProjectService } from '../../../services/project.service';
import { ToastService } from '../../../services/toast.service';

function today(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Reactive form over `ProjectRequest`. The owner is always the signed-in user —
 * project-service rejects any `ownerId` that is not a PROJECT_OWNER anyway.
 */
@Component({
  selector: 'app-create-project',
  standalone: false,
  templateUrl: './create-project.html',
  styleUrl: './create-project.css',
})
export class CreateProject {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly projects = inject(ProjectService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  private readonly initialValue = {
    name: '',
    description: '',
    startDate: today(),
    endDate: '',
  };

  protected readonly owner = this.auth.currentUser;
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly dashboardRoute = ROUTES.ownerDashboard;
  protected readonly minimumStartDate = today();

  protected readonly form = this.fb.nonNullable.group(
    {
      // `projects.name` is UNIQUE in the schema and `@NotBlank` on the DTO.
      name: ['', [trimmedRequired, Validators.maxLength(150)]],
      description: ['', [Validators.maxLength(1000)]],
      startDate: [today(), [Validators.required, notBeforeToday]],
      // Optional on the DTO, but the case study asks the owner to plan an end date.
      endDate: ['', [Validators.required]],
    },
    { validators: dateRangeValidator('startDate', 'endDate') },
  );

  protected reset(): void {
    this.form.reset(this.initialValue);
    this.errorMessage.set(null);
  }

  protected submit(): void {
    const ownerId = this.auth.getUserId();
    if (this.form.invalid || this.submitting() || ownerId === null) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const request: ProjectRequest = {
      name: raw.name.trim(),
      description: raw.description.trim() === '' ? null : raw.description.trim(),
      ownerId,
      startDate: raw.startDate,
      endDate: raw.endDate === '' ? null : raw.endDate,
    };

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.projects
      .createProject(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (project) => {
          this.submitting.set(false);
          this.toast.success(`Project "${project.name}" created.`);
          void this.router.navigate([ROUTES.ownerDashboard]);
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          this.errorMessage.set(toUserMessage(error, 'The project could not be created.'));
        },
      });
  }
}
