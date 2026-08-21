import { Injectable } from '@angular/core';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';

import { UserResponse } from '../models/user.model';
import { UserService } from './user.service';

/**
 * Caches `GET /api/users` for the lifetime of the page so that boards, cards and
 * comment timelines can turn the ids the API returns into names without each
 * screen re-fetching the same list.
 */
@Injectable({ providedIn: 'root' })
export class UserDirectoryService {
  private cache$: Observable<readonly UserResponse[]> | null = null;

  constructor(private readonly users: UserService) {}

  /** Never fails the caller: an unreadable directory degrades to "no names". */
  list(): Observable<readonly UserResponse[]> {
    this.cache$ ??= this.users.getAllUsers().pipe(
      catchError(() => of<UserResponse[]>([])),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.cache$;
  }

  byId(): Observable<ReadonlyMap<number, UserResponse>> {
    return this.list().pipe(map((users) => new Map(users.map((user) => [user.id, user]))));
  }

  assignees(): Observable<readonly UserResponse[]> {
    return this.list().pipe(map((users) => users.filter((user) => user.role === 'ASSIGNEE')));
  }

  /** Drops the cache, e.g. after a new user signs up in the same tab. */
  invalidate(): void {
    this.cache$ = null;
  }
}
