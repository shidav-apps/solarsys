---
applyTo: 'projects/main-app/src/**/*.ts'
description: 'Structure and implement NgRx signal stores.'
---

# Signal stores

Put each store in its own folder. Choose its provider scope according to
lifespan and locality: application-lifetime state belongs in a root store;
state used only by a page or dialog should be scoped to that page or dialog.
Expose only the state, computed values, status and methods consumers need.

## Files and state

- `XXX.slice.ts` defines the state interface and initial state constant.
- `XXX.store.ts` composes the store and its public API.
- `XXX.updaters.ts` contains non-trivial immutable state updaters. Each updater
  returns `PartialStateUpdater<Slice>`; keep transformations pure. An extremely
  trivial, one-line update may be written directly in the store. Do not compress
  complex logic into one line to avoid extracting it.
- If displayed state is clearly separate from core state and relatively complex,
  put its interface in `XXX.vm.ts` and pure calculation functions in
  `XXX.vm-builder.ts`. Builders return view models, not state updaters.
- Put calculations for computed values that require more than one line in
  pure functions in `XXX.computed.ts`. Keep computations and view-model builders
  independent of store mutations.

Use the maintained `@ngrx-toolkit/core` package (formerly
`@angular-architects/ngrx-toolkit`) for `withDevtools` and `updateState`.
Enable DevTools in every store in all environments and use `updateState`, not
`patchState`, to name state transitions. Name stores after their feature, such
as `Auth` or `LibTable`, and transitions after the event or operation, such as
`sessionChanged`; do not include sensitive values in labels. Use
`withGlitchTracking()` when each synchronous intermediate transition must be
visible. Multiple instances of a scoped store are indexed by the toolkit.

For asynchronous reads, use Angular Resource APIs; for writes, use NgRx Toolkit
mutations. Create resources and mutations privately inside the store and expose
only the methods or properties consumers need. Preserve the operation's error
and concurrency behavior. Continuous external event streams, such as Firebase
Auth session observation, can use an appropriately cleaned-up subscription.

## Store composition

- Put the feature's persistent data in its slice. A resource loads data; it is
  not a substitute for the state the store is responsible for maintaining.
- Use `withProps` for private injected dependencies, resources, and mutations
  needed by multiple store features. Prefix private props with `_`.
- Use `withComputed` for computed signals and `withMethods` only for methods.
  Use `withHooks` for lifecycle work such as watching another store or applying
  successful resource results. Keep non-trivial state updates in updaters.
- When a successful resource result updates state, ensure it still belongs to
  the current request or session. Clear session-specific state when its owner
  changes; cancellation alone does not guarantee old work stops.

### Avoid

```ts
withMethods((_, api = inject(API_SERVICE)) => {
  const data = resource({ loader: ({ abortSignal }) => api.getApplicationMetadata(abortSignal) });
  return {
    data: computed(() => data.value()),
    retry: () => data.reload(),
  };
})
```

This hides the feature's data in a resource instead of the slice, keeps the
dependency inside `withMethods`, and returns a computed signal from `withMethods`.

### Prefer

This excerpt from `MetadataStore` keeps `metadata` in `MetadataSlice`, injects
dependencies as private props, and uses the resource only for loading:

```ts
export interface MetadataSlice {
  readonly metadata: Api.GetApplicationMetadataResponse | null;
  readonly _owner: { readonly uid: string } | null;
}

export const initialMetadataSlice: MetadataSlice = {
  metadata: null,
  _owner: null,
};
```

```ts
withState(initialMetadataSlice),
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
```

`identityChanged` clears metadata and creates a new owner object. The
`metadataLoaded` updater checks that object by reference before applying the
result; stale results leave the state unchanged, including when the same user
signs out and back in.

```ts
export function metadataLoaded(
  owner: NonNullable<MetadataSlice['_owner']>,
  metadata: NonNullable<MetadataSlice['metadata']>,
): PartialStateUpdater<MetadataSlice> {
  return (state) => state._owner === owner ? { metadata } : {};
}
```

## Examples

- [`MetadataStore`](../../projects/main-app/src/app/metadata/store/metadata.store.ts)
  keeps loaded metadata in its slice, with private dependencies and resource,
  computed status, and a session-aware resource success hook.
- [`AuthStore`](../../projects/main-app/src/app/auth/store/auth.store.ts) is
  application-scoped; its [slice](../../projects/main-app/src/app/auth/store/auth.slice.ts)
  and [updater](../../projects/main-app/src/app/auth/store/auth.updaters.ts)
  are separate, and its mutations remain private.
- [`LibTableStore`](../../projects/main-app/src/lib/lib-table/store/lib-table.store.ts)
  is component-scoped. Its [slice](../../projects/main-app/src/lib/lib-table/store/lib-table.slice.ts),
  [updaters](../../projects/main-app/src/lib/lib-table/store/lib-table.updaters.ts),
  [view model](../../projects/main-app/src/lib/lib-table/store/lib-table.vm.ts),
  and [builder](../../projects/main-app/src/lib/lib-table/store/lib-table.vm-builder.ts)
  separate settable table state from calculated rows.
