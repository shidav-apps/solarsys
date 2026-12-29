import { User } from '@angular/fire/auth';
import { PartialStateUpdater } from '@ngrx/signals';
import { AuthSlice } from './auth.slice';

export function sessionChanged(user: User | null): PartialStateUpdater<AuthSlice> {
  return (state) => ({
    session: user
      ? { status: 'authenticated', user }
      : { status: 'unauthenticated', reason: state._signOutRequested ? 'signOut' : 'other' },
    _signOutRequested: user ? state._signOutRequested : false,
  });
}
