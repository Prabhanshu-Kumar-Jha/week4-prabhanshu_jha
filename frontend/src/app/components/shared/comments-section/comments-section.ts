import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { toUserMessage } from '../../../core/utils/error.util';
import { trimmedRequired } from '../../../core/utils/validators';
import { COMMENT_MAX_LENGTH, CommentResponse, CommentView } from '../../../models/comment.model';
import { AuthService } from '../../../services/auth.service';
import { CommentService } from '../../../services/comment.service';
import { ToastService } from '../../../services/toast.service';
import { UserDirectoryService } from '../../../services/user-directory.service';

/**
 * Issue comment timeline plus composer, shared by the owner and assignee detail
 * screens. Authorisation is advisory here — comment-service decides who may
 * write, and a 403 is surfaced verbatim.
 */
@Component({
  selector: 'app-comments-section',
  standalone: false,
  templateUrl: './comments-section.html',
  styleUrl: './comments-section.css',
})
export class CommentsSection implements OnInit {
  readonly issueId = input.required<number>();
  /**
   * Whether the signed-in user is the issue assignee or the project owner. Only
   * hides the composer; the server still has the final word.
   */
  readonly canComment = input<boolean>(true);

  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly commentService = inject(CommentService);
  private readonly directory = inject(UserDirectoryService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly maxLength = COMMENT_MAX_LENGTH;
  protected readonly comments = signal<readonly CommentView[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly submitting = signal(false);
  protected readonly busyCommentId = signal<number | null>(null);
  protected readonly editingId = signal<number | null>(null);
  protected readonly pendingDelete = signal<CommentView | null>(null);

  protected readonly composer = this.fb.nonNullable.group({
    body: ['', [trimmedRequired, Validators.maxLength(COMMENT_MAX_LENGTH)]],
  });

  protected readonly editor = this.fb.nonNullable.group({
    body: ['', [trimmedRequired, Validators.maxLength(COMMENT_MAX_LENGTH)]],
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(null);

    forkJoin({
      comments: this.commentService.getCommentsForIssue(this.issueId()),
      authors: this.directory.byId(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ comments, authors }) => {
          const currentUserId = this.auth.getUserId();
          this.comments.set(
            comments.map((comment) => ({
              comment,
              author: authors.get(comment.authorId) ?? null,
              own: comment.authorId === currentUserId,
            })),
          );
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loadError.set(toUserMessage(error, 'Comments could not be loaded.'));
          this.loading.set(false);
        },
      });
  }

  protected submit(): void {
    const authorId = this.auth.getUserId();
    if (this.composer.invalid || this.submitting() || authorId === null) {
      this.composer.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.commentService
      .createComment({
        issueId: this.issueId(),
        authorId,
        body: this.composer.controls.body.value.trim(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.composer.reset({ body: '' });
          this.submitting.set(false);
          this.toast.success('Comment added.');
          this.load();
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          this.toast.error(toUserMessage(error, 'The comment could not be posted.'));
        },
      });
  }

  protected startEdit(view: CommentView): void {
    this.editingId.set(view.comment.id);
    this.editor.reset({ body: view.comment.body });
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  protected saveEdit(view: CommentView): void {
    if (this.editor.invalid || this.busyCommentId() !== null) {
      this.editor.markAllAsTouched();
      return;
    }

    this.busyCommentId.set(view.comment.id);
    this.commentService
      .updateComment(view.comment.id, {
        issueId: view.comment.issueId,
        authorId: view.comment.authorId,
        body: this.editor.controls.body.value.trim(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.replace(updated);
          this.busyCommentId.set(null);
          this.editingId.set(null);
          this.toast.success('Comment updated.');
        },
        error: (error: unknown) => {
          this.busyCommentId.set(null);
          this.toast.error(toUserMessage(error, 'The comment could not be updated.'));
        },
      });
  }

  protected requestDelete(view: CommentView): void {
    this.pendingDelete.set(view);
  }

  protected cancelDelete(): void {
    this.pendingDelete.set(null);
  }

  protected confirmDelete(): void {
    const target = this.pendingDelete();
    if (!target || this.busyCommentId() !== null) {
      return;
    }

    this.busyCommentId.set(target.comment.id);
    this.commentService
      .deleteComment(target.comment.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.comments.update((all) => all.filter((v) => v.comment.id !== target.comment.id));
          this.busyCommentId.set(null);
          this.pendingDelete.set(null);
          this.toast.success('Comment deleted.');
        },
        error: (error: unknown) => {
          this.busyCommentId.set(null);
          this.pendingDelete.set(null);
          this.toast.error(toUserMessage(error, 'The comment could not be deleted.'));
        },
      });
  }

  private replace(updated: CommentResponse): void {
    this.comments.update((all) =>
      all.map((view) => (view.comment.id === updated.id ? { ...view, comment: updated } : view)),
    );
  }
}
