import { EnvironmentInjector, inject, runInInjectionContext } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Auth, authState, signInWithEmailAndPassword, signOut } from '@angular/fire/auth';
import { signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import {
  mergeOp,
  MutationResult,
  rxMutation,
  updateState,
  withDevtools,
  withGlitchTracking,
} from '@ngrx-toolkit/core';
import { defer, delay, from, of, switchMap, timer } from 'rxjs';
import { environment } from '../../../environments/environment';
import { initialAuthSlice } from './auth.slice';
import { sessionChanged } from './auth.updaters';

const LOCAL_SIGN_IN_DELAY_MS = 2_000;
const SIGN_IN_SUCCESS_DISPLAY_MS = 800;

async function ensureMutationSucceeded(result: Promise<MutationResult<unknown>>): Promise<void> {
  const outcome = await result;
  if (outcome.status === 'error') {
    throw outcome.error;
  }
  if (outcome.status === 'aborted') {
    throw new Error('Authentication operation was aborted');
  }
}

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState(initialAuthSlice),
  withDevtools('Auth', withGlitchTracking()),
  withMethods((store, auth = inject(Auth), injector = inject(EnvironmentInjector)) => {
    const signInMutation = rxMutation({
      operation: ({ email, password }: { email: string; password: string }) =>
        (environment.isLocal && environment.useEmulators ? timer(LOCAL_SIGN_IN_DELAY_MS) : of(0)).pipe(
          switchMap(() =>
            defer(() =>
              from(
                runInInjectionContext(injector, () =>
                  signInWithEmailAndPassword(auth, email, password),
                ),
              ),
            ).pipe(delay(SIGN_IN_SUCCESS_DISPLAY_MS)),
          ),
        ),
      operator: mergeOp,
    });
    const signOutMutation = rxMutation({
      operation: (_: void) =>
        defer(() => from(runInInjectionContext(injector, () => signOut(auth)))),
      operator: mergeOp,
    });

    return {
      signInPending: signInMutation.isPending,
      signIn: (email: string, password: string): Promise<void> =>
        ensureMutationSucceeded(signInMutation({ email, password })),
      async signOut(): Promise<void> {
        updateState(store, 'signOutRequested', {
          _signOutRequested: store.session().status !== 'unauthenticated',
        });
        try {
          await ensureMutationSucceeded(signOutMutation());
        } catch (error) {
          updateState(store, 'signOutFailed', { _signOutRequested: false });
          throw error;
        }
      },
    };
  }),
  withHooks({
    onInit(store, auth = inject(Auth)) {
      authState(auth)
        .pipe(takeUntilDestroyed())
        .subscribe({
          next: (user) => updateState(store, 'sessionChanged', sessionChanged(user)),
          error: (error: unknown) => {
            console.error('Unable to observe authentication state', error);
            updateState(store, 'sessionObservationFailed', {
              session: { status: 'error' },
              _signOutRequested: false,
            });
          },
        });
    },
  }),
);
