import { EnvironmentInjector, inject, runInInjectionContext } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Auth, authState, signInWithEmailAndPassword, signOut, User } from '@angular/fire/auth';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';

export type AuthSession =
  | { readonly status: 'initializing' }
  | { readonly status: 'unauthenticated' }
  | { readonly status: 'authenticated'; readonly user: User }
  | { readonly status: 'error' };

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState<{ session: AuthSession }>({ session: { status: 'initializing' } }),
  withMethods((_store, auth = inject(Auth), injector = inject(EnvironmentInjector)) => ({
    async signIn(email: string, password: string): Promise<void> {
      await runInInjectionContext(injector, () => signInWithEmailAndPassword(auth, email, password));
    },
    async signOut(): Promise<void> {
      await runInInjectionContext(injector, () => signOut(auth));
    },
  })),
  withHooks({
    onInit(store, auth = inject(Auth)) {
      authState(auth)
        .pipe(takeUntilDestroyed())
        .subscribe({
          next: (user) =>
            patchState(store, {
              session: user
                ? { status: 'authenticated', user }
                : { status: 'unauthenticated' },
            }),
          error: (error: unknown) => {
            console.error('Unable to observe authentication state', error);
            patchState(store, { session: { status: 'error' } });
          },
        });
    },
  }),
);
