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

## Examples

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
