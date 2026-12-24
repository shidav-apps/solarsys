import {
  EnvironmentProviders,
  Service,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router, UrlTree } from '@angular/router';
import { filter, map, of, pairwise, switchMap, take } from 'rxjs';
import { AuthSession } from './store/auth.slice';
import { AuthStore } from './store/auth.store';
import { ReferenceDataStore } from '../reference-data/store/reference-data.store';

function sameIdentity(previous: AuthSession, current: AuthSession): boolean {
  if (previous.status === 'authenticated' && current.status === 'authenticated') {
    return previous.user.uid === current.user.uid;
  }
  return previous.status === current.status;
}

@Service({ autoProvided: false })
export class AuthRoutingCoordinator {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly sessionChanges = toObservable<AuthSession>(this.auth.session);
  private readonly signInPending = toObservable(this.auth.signInPending);
  private failedTarget: UrlTree | null = null;
  private navigationSequence = 0;
  readonly navigationError = signal(false);

  constructor() {
    inject(ReferenceDataStore);
    this.sessionChanges
      .pipe(
        filter((session) => session.status !== 'initializing'),
        pairwise(),
        filter(([previous, current]) => !sameIdentity(previous, current)),
        switchMap(([, current]) => current.status === 'authenticated'
          ? this.signInPending.pipe(filter(() => !this.auth.signInPending()), take(1), map(() => current))
          : of(current)),
        takeUntilDestroyed(),
      )
      .subscribe((current) => {
        const logout = current.status === 'unauthenticated' && current.reason === 'signOut';
        const navigation = this.router.currentNavigation();
        const target = logout
          ? this.router.parseUrl('/')
          : (navigation?.extractedUrl ?? this.router.parseUrl(this.router.url));
        void this.navigate(target, logout || !navigation);
      });
  }

  retry(): void {
    if (this.failedTarget) {
      void this.navigate(this.failedTarget, true);
    }
  }

  private async navigate(target: UrlTree, replaceUrl: boolean): Promise<void> {
    const sequence = ++this.navigationSequence;
    this.navigationError.set(false);
    try {
      const completed = await this.router.navigateByUrl(target, {
        onSameUrlNavigation: 'reload',
        replaceUrl,
      });
      if (sequence !== this.navigationSequence) {
        return;
      }
      if (!completed) {
        throw new Error('Authentication route re-evaluation was cancelled');
      }
      this.failedTarget = null;
    } catch (error) {
      if (sequence !== this.navigationSequence) {
        return;
      }
      console.error('Unable to re-evaluate authentication route', error);
      this.failedTarget = target;
      this.navigationError.set(true);
    }
  }
}

export function provideAuthAwareRouting(): EnvironmentProviders {
  return makeEnvironmentProviders([
    AuthRoutingCoordinator,
    provideEnvironmentInitializer(() => inject(AuthRoutingCoordinator)),
  ]);
}
