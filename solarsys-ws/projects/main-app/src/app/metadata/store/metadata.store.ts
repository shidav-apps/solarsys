import { computed, effect, inject, resource } from '@angular/core';
import { signalStore, watchState, withComputed, withHooks, withMethods, withProps, withState } from '@ngrx/signals';
import { updateState, withDevtools, withMapper } from '@ngrx-toolkit/core';
import { API_SERVICE } from '../../api/api.service';
import { AuthStore } from '../../auth/store/auth.store';
import { initialMetadataSlice, type MetadataSlice } from './metadata.slice';
import { identityChanged, metadataLoaded } from './metadata.updaters';

export const MetadataStore = signalStore(
  { providedIn: 'root' },
  withState(initialMetadataSlice),
  withDevtools('Metadata', withMapper<MetadataSlice>(({ _owner, metadata }) => ({
    authenticated: _owner !== null,
    metadata,
  }))),
  withProps(() => ({
    _api: inject(API_SERVICE),
    _auth: inject(AuthStore),
  })),
  withProps((store) => ({
    _metadataResource: resource({
      params: () => store._owner() ?? undefined,
      loader: async ({ params, abortSignal }) => ({
        owner: params,
        metadata: await store._api.getApplicationMetadata(abortSignal),
      }),
    }),
  })),
  withComputed((store) => ({
    error: computed(() => store._owner() !== null && store._metadataResource.status() === 'error'),
  })),
  withMethods((store) => ({
    retry: () => store._metadataResource.reload(),
  })),
  withHooks({
    onInit(store) {
      watchState(store._auth, ({ session }) => {
        const uid = session.status === 'authenticated' ? session.user.uid : null;
        if ((store._owner()?.uid ?? null) !== uid) {
          updateState(store, 'identityChanged', identityChanged(uid));
        }
      });
      effect(() => {
        const metadata = store._metadataResource;
        if (metadata.status() !== 'resolved' || !metadata.hasValue()) return;
        const result = metadata.value();
        updateState(store, 'metadataLoaded', metadataLoaded(result.owner, result.metadata));
      });
    },
  }),
);
