import { Component, DestroyRef, HostListener, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/**
 * Authenticated layout: a fixed sidebar, a header and the routed content. Owns
 * the mobile drawer state so the header can toggle what the sidebar renders.
 */
@Component({
  selector: 'app-shell',
  standalone: false,
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css',
})
export class AppShell implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  protected readonly drawerOpen = signal(false);

  constructor(private readonly router: Router) {}

  ngOnInit(): void {
    // Any navigation closes the drawer, so a tapped link never leaves it open.
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.drawerOpen.set(false));
  }

  protected toggleDrawer(): void {
    this.drawerOpen.update((open) => !open);
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.closeDrawer();
  }
}
