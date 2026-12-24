import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanMatchFn } from '@angular/router';
import { filter, map, take } from 'rxjs';
import { AuthSession } from './store/auth.slice';
import { AuthStore } from './store/auth.store';

function isDecided(session: AuthSession): boolean {
  return session.status !== 'initializing';
}

export const matchAuthenticated: CanMatchFn = () =>
  toObservable<AuthSession>(inject(AuthStore).session).pipe(
    filter(isDecided),
    map((session) => session.status === 'authenticated'),
    take(1),
  );

export const matchUnauthenticated: CanMatchFn = () =>
  toObservable<AuthSession>(inject(AuthStore).session).pipe(
    filter(isDecided),
    map((session) => session.status === 'unauthenticated'),
    take(1),
  );
