---
applyTo: 'projects/main-app/src/**/*.ts'
description: 'Maintain the application API contract, models, and mock implementation.'
---

# Application API

The application data contract lives in `projects/main-app/src/app/api`.
Inject the `API_SERVICE` token in consumers; do not import `MockApiService` or
mock data outside the API implementation and its tests. The `ApiService`
interface defines asynchronous operations independently of the transport.
Implement it without class inheritance. API models in
`api/models` are readonly and use stable identifiers. They represent the
arguments and results of those operations, not component state or Firebase SDK
types. The initial `getSites` operation returns the complete accessible site
snapshot; authentication and session management remain in `AuthStore`.

When a feature needs an API operation or model:

1. Consult the feature specification and existing API models; add only the
   contract and fields needed for the feature. Distinguish inputs, summaries,
   and details when their requirements differ. Specify ordering, pagination,
   nullability, errors, and mutation behavior where relevant; do not invent
   backend endpoints or silently represent failures as empty results.
2. Add or update readonly models in `api/models` and the operation on
   `ApiService`. Use serializable values and UTC timestamps where applicable.
3. Implement the operation in `api/mock` with meaningful, realistic synthetic
   data inspired by the application specifications, not generic example labels.
   Match the contract's behavior and error semantics, including filtering,
   ordering, and mutations when specified. Rely on readonly types rather than
   cloning solely to prevent consumer mutations; copy data when independent
   snapshots are required by the contract. Await the shared `mockDelay` once
   per mock API operation to simulate 50–700 ms of latency, most often around
   200 ms. Validate changes using existing tests or other appropriate checks;
   do not create `.spec.ts` files.
4. Update the real backend implementation and its contract tests when it
   exists. Keep both implementations consistent. All environments currently
   use the mock; the planned real implementation will use Firebase Functions.
5. Consume the contract through dependency injection and handle loading and
   errors in the feature. Update the API documentation and provider selection
   whenever their behavior changes.

All configurations supply the mock API. It does not mock Firebase Auth:
local sign-in still requires the configured Auth emulator. The mock API itself
does not check authentication. Mock data must never contain real user or
customer information.
