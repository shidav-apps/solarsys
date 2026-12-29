---
applyTo: 'projects/main-app/src/**/*.ts'
description: 'Maintain the application API contract and callable transport.'
---

# Application API

Consumers inject `API_SERVICE` and depend on `ApiContract`, not the transport
or mock implementation. Backend-owned readonly, serializable types are exposed
through `@common-model` on both client and server. Import the named type
namespaces with `import type { Api, Model } from '@common-model'`; use only
the namespaces needed. The browser must never import server runtime modules.

The client uses the existing regional Firebase Functions provider in every
configuration: local calls the emulator, while development and production use
their configured projects. The shared callable handler resolves
`SOLARSYS_ENVIRONMENT`, dynamically selects the backend provider, and delegates
validated inputs to the selected `BackendApi` method.
`local-mock` uses the fixture-backed `mockApi(auth, signal)` implementation.
`local-sql`, `dev`, and `prod` use the same `sqlApi(auth, signal)`, which
requires a Firebase-authenticated user at factory creation. Any authenticated
user can read its exposed data. Call types and site/customer details come from
SQL; dashboard calls and their assignments are synthetic proof-of-concept data.
Missing customers and missing or ambiguous site areas use explicitly labelled
synthetic values. Never put real customer or user data in the fixture.

When adding an operation, define its request and response types together in
`functions/src/models/api/<operation>.api.ts` and export them from the API
barrel. Validate untrusted input at the callable boundary, and keep handlers
thin. Preserve the SQL authentication check and do not add roles or allowlists
without an explicit authorization decision. Mock authentication is unchanged.
Specify the request and response types explicitly in `onCall` generics;
these types do not replace runtime validation.
Do not silently turn failures into empty results. Keep continuation values
opaque and query-specific. Client cancellation uses a per-request callable and
abort wrapper; server code cooperates with the disconnect signal. Keep store
identity and generation guards because cancellation cannot guarantee that
backend work stops.

The mock simulates one triangular 50–700 ms delay per API operation, peaking at
200 ms. Clients calculate local calendar boundaries in UTC; Functions do not
infer the user's timezone. Update related documentation when this contract changes.
Do not allow `local-mock` in deployed environments; deployed aliases must remain
SQL-backed only (`dev` for `solarsys-dev`, `prod` for `solarsys-prod`).
