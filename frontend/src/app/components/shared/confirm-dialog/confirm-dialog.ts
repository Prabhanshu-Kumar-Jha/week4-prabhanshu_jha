import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Output,
  ViewChild,
  input,
} from '@angular/core';

/**
 * Accessible confirmation modal. The host decides when to render it (`@if`), so
 * the component only has to describe the choice and report the answer.
 */
@Component({
  selector: 'app-confirm-dialog',
  standalone: false,
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.css',
})
export class ConfirmDialog implements AfterViewInit {
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  /** Optional line naming exactly what will be affected. */
  readonly detail = input<string>('');
  readonly confirmLabel = input('Delete');
  readonly cancelLabel = input('Cancel');
  readonly busy = input(false);

  @Output() readonly confirmed = new EventEmitter<void>();
  @Output() readonly cancelled = new EventEmitter<void>();

  @ViewChild('cancelButton') private cancelButton?: ElementRef<HTMLButtonElement>;

  ngAfterViewInit(): void {
    this.cancelButton?.nativeElement.focus();
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (!this.busy()) {
      this.cancelled.emit();
    }
  }
}
