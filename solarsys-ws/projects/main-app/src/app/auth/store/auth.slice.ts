import { User } from '@angular/fire/auth';

export type AuthSession =
  | { readonly status: 'initializing' }
  | { readonly status: 'unauthenticated'; readonly reason: 'signOut' | 'other' }
  | { readonly status: 'authenticated'; readonly user: User }
  | { readonly status: 'error' };

export interface AuthSlice {
  readonly session: AuthSession;
  readonly _signOutRequested: boolean;
}

export const initialAuthSlice: AuthSlice = {
  session: { status: 'initializing' },
  _signOutRequested: false,
};
