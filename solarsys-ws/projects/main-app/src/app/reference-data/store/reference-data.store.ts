import { computed, inject, resource, signal } from '@angular/core';
import { signalStore, watchState, withMethods } from '@ngrx/signals';
import { withDevtools } from '@ngrx-toolkit/core';
import { API_SERVICE } from '../../api/api.service';
import { AuthStore } from '../../auth/store/auth.store';

export const ReferenceDataStore = signalStore(
  { providedIn: 'root' },
  withDevtools('ReferenceData'),
  withMethods((_, api = inject(API_SERVICE), auth = inject(AuthStore)) => {
    const identity = signal<{ readonly uid: string | null; readonly epoch: number }>({ uid: null, epoch: 0 });
    watchState(auth, ({ session }) => {
      const uid = session.status === 'authenticated' ? session.user.uid : null;
      if (identity().uid !== uid) {
        identity.update((previous) => ({ uid, epoch: previous.epoch + 1 }));
      }
    });
    const references = resource({
      params: () => identity().uid ? identity() : undefined,
      loader: async ({ params, abortSignal }) => {
        const [sites, configuration] = await Promise.all([
          api.getSites(abortSignal),
          api.getReferenceConfiguration(abortSignal),
        ]);
        return { ...params, sites, configuration };
      },
    });
    const snapshot = computed(() => {
      if (!references.hasValue()) return null;
      const value = references.value();
      const current = identity();
      return value.uid === current.uid && value.epoch === current.epoch ? value : null;
    });

    return {
      snapshot,
      loading: computed(() => identity().uid !== null && !snapshot() && references.status() !== 'error'),
      error: computed(() => identity().uid !== null && references.status() === 'error'),
      retry: () => references.reload(),
    };
  }),
);
