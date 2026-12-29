# Step 03: Select the backend API implementation by environment

## Status and scope

This plan introduces an explicit backend environment and separates the current
mock API from the future SQL-backed API. Firebase callable Functions remain the
only backend transport in every environment. The shared `handle` function in
`functions/src/index.ts` resolves the validated environment and uses its lazy
factory importer to create the selected API implementation.

This step creates the SQL API in its final structural shape, but does not connect
to Cloud SQL or add the connector, migrations, schema, credentials, or seed
data. Every SQL API operation initially throws an explicit Firebase
`unimplemented` error.

Because `dev` and `prod` select that unimplemented SQL API, this intermediate
step must not be deployed to an active environment until the SQL implementation
is ready. The deployment configuration is still added now so the eventual
environment mapping is explicit and cannot silently fall back to the mock.

## Concept

The client and callable API contract do not change:

```text
Angular
  -> Firebase callable Function
    -> handle(request, signal, operation)
      -> read and validate SOLARSYS_ENVIRONMENT
      -> select BackendApi implementation
        -> local-mock: mockApi(auth, signal)
        -> local-sql:  sqlApi(auth, signal)
        -> dev:        sqlApi(auth, signal)
        -> prod:       sqlApi(auth, signal)
      -> invoke the selected BackendApi method
```

`mockApi()` and `sqlApi()` have the same factory signature and both return
`BackendApi`. Callable exports continue to validate their inputs and delegate
through `handle`; they do not contain environment or persistence logic.

Both implementations are compiled into `functions/lib`. `handle` uses a dynamic
import after resolving the environment, so only the selected implementation
module is evaluated by the Functions runtime. Separate TypeScript builds are
intentionally avoided because they would duplicate build configuration and
create a risk of deploying an artifact built for the wrong provider.

The names, paths, values, error codes, and command behavior in this plan are
normative. Do not substitute a second provider abstraction, dependency-injection
container, class hierarchy, or build-time source replacement.

## Environment contract

Use the non-secret, validated parameter `SOLARSYS_ENVIRONMENT` with exactly these
values:

| Value | Allowed runtime | API implementation | SQL target after implementation |
|---|---|---|---|
| `local-mock` | Firebase Functions emulator | `mockApi()` | None |
| `local-sql` | Firebase Functions emulator | `sqlApi()` stub | Shared `solarsys-dev` Cloud SQL instance |
| `dev` | Deployed `solarsys-dev` Functions | `sqlApi()` stub | `solarsys-dev` Cloud SQL instance |
| `prod` | Deployed `solarsys-prod` Functions | `sqlApi()` stub | `solarsys-prod` Cloud SQL instance |

Use `defineString` from `firebase-functions/params` rather than legacy
`functions.config()`. Validate the value before selecting an implementation.
Missing or unknown values fail explicitly; there is no code-level default.

In `functions/src/api/environment.ts`, use these exact public names:

```ts
export type BackendEnvironment = 'dev' | 'prod' | 'local-sql' | 'local-mock';
export const backendEnvironment = defineString('SOLARSYS_ENVIRONMENT');
export function resolveBackendEnvironment(): BackendEnvironment;
```

`resolveBackendEnvironment()` reads `backendEnvironment.value()` when a request
is handled, not during module initialization. It uses the built-in
`projectID.value()` parameter for the effective Firebase project and treats the
runtime as emulated only when `process.env['FUNCTIONS_EMULATOR'] === 'true'`.
Validate the complete tuple:

| Environment | Emulator required | Required project ID |
|---|---:|---|
| `local-mock` | Yes | `solarsys-dev` |
| `local-sql` | Yes | `solarsys-dev` |
| `dev` | No | `solarsys-dev` |
| `prod` | No | `solarsys-prod` |

For a missing value, unknown value, emulator mismatch, or project mismatch:

1. Log `Invalid backend environment configuration` at error level with the
   configured value or `unset`, emulator boolean, and project ID. These values
   are non-secret.
2. Throw `HttpsError('failed-precondition',
   'Backend environment configuration is invalid')`.

These checks prevent a configuration mistake from enabling the mock in a
deployed environment or connecting a deployment to the wrong future database.

## API structure

Refactor the current API files into these responsibilities:

| File | Responsibility |
|---|---|
| `functions/src/api/api.ts` | Declare and export `BackendApi`, `BackendAuth`, and `BackendApiFactory`. It contains no mock or SQL implementation. |
| `functions/src/api/mock/mock-api.ts` | Export `mockApi(auth, signal)` and contain the behavior currently implemented by `api(auth, signal)`. Reuse the existing mock data, delay, and dashboard-query helpers without changing behavior. |
| `functions/src/api/sql/sql-api.ts` | Export `sqlApi(auth, signal)` with the same factory shape. Return a complete `BackendApi`; every method initially throws `HttpsError("unimplemented", ...)`. |
| `functions/src/api/environment.ts` | Define `SOLARSYS_ENVIRONMENT`, its four-value TypeScript union, strict parsing, runtime/project consistency validation, and the lazy API factory importer for each valid environment. |
| `functions/src/index.ts` | Resolve the environment, await its API factory importer, create the API, and invoke the requested operation. |

Use these exact shared factory types:

```ts
export type BackendAuth = CallableRequest<unknown>['auth'];
export type BackendApiFactory = (
  auth: BackendAuth,
  signal?: AbortSignal
) => BackendApi;
```

Declare both factories against that type:

```ts
export const mockApi: BackendApiFactory = (auth, signal) => { /* existing behavior */ };
export const sqlApi: BackendApiFactory = (_auth, _signal) => { /* stub */ };
```

`handle` imports `BackendApi` as a type and imports no provider at module scope.
Each validated environment tuple owns an async `apiFactory` importer:

- `local-mock`: dynamically import `./mock/mock-api.js` and return `mockApi`.
- `local-sql`, `dev`, and `prod`: dynamically import `./sql/sql-api.js` and
  return `sqlApi`.

Inside its existing `try`, `handle` resolves the environment, awaits
`importBackendApiFactory(environment)`, and calls the returned factory.

Pass `request.auth` and the existing signal unchanged. Invoke the supplied
operation exactly once with the selected `BackendApi`.

The SQL stub must implement all current methods:

- `getApplicationMetadata`
- `getDashboardCounts`
- `queryDashboard`

Each SQL method is `async`, retains its interface parameter where applicable,
and throws:

```ts
new HttpsError('unimplemented', 'SQL-backed API is not implemented')
```

Do not return empty metadata, counts, rows, or other success-shaped placeholders.

Rename the existing log message from “Mock API operation failed” to an
implementation-neutral `Backend API operation failed`. Preserve the current
behavior of passing through existing `HttpsError` instances and mapping every
other failure to `HttpsError('internal', 'Unable to complete request')`.

## Local commands

Provide explicit local commands:

```powershell
npm run srv-mock
npm run srv-sql
```

Add two Firebase aliases to `.firebaserc`; both resolve to the existing
development project:

```json
{
  "projects": {
    "dev": "solarsys-dev",
    "prod": "solarsys-prod",
    "local-mock": "solarsys-dev",
    "local-sql": "solarsys-dev"
  }
}
```

Add committed, non-secret parameter files:

```text
functions/.env.local-mock
  SOLARSYS_ENVIRONMENT=local-mock

functions/.env.local-sql
  SOLARSYS_ENVIRONMENT=local-sql
```

The local scripts select the corresponding Firebase alias. Do not attempt to
override `SOLARSYS_ENVIRONMENT` with `cross-env`: the Functions emulator loads
project/alias dotenv values into the runtime, which can override the launching
shell value.

Use these exact root scripts:

```json
{
  "srv": "npm run srv-mock",
  "srv-mock": "node scripts/start-local-backend.mjs local-mock",
  "srv-sql": "node scripts/start-local-backend.mjs local-sql"
}
```

Add `scripts/start-local-backend.mjs` as the single orchestration entry point.
It accepts exactly one argument, `local-mock` or `local-sql`, rejects anything
else before starting processes, and passes that value to Firebase CLI as the
explicit `--project` alias. Preserve the current `srv` workflow exactly:

1. Run the existing `kill` script.
2. Build Functions.
3. Start Auth, Functions, and Storage emulators with the selected alias,
   inspector, import directory, and export-on-exit directory.
4. Wait for ports `9099`, `5001`, and `9199`.
5. Run the existing Firebase emulator seed with its current Auth, Storage, and
   `GCLOUD_PROJECT=solarsys-dev` environment.
6. If emulator startup or seeding fails, terminate the other child and return a
   nonzero exit code.
7. Forward Ctrl+C and termination to child processes so emulator export-on-exit
   still completes.

Reuse the installed `concurrently`, `wait-on`, and `cross-env` executables from
the orchestration script or private npm helpers; do not duplicate the full
workflow between the two public scripts.

`srv-mock` requires no SQL Server, Google Cloud database connection, or database
credentials. `srv-sql` starts the same emulator stack but does not connect to
Cloud SQL in this groundwork step because `sqlApi()` is deliberately
unimplemented.

The later SQL implementation step will extend only `srv-sql` with Google
Application Default Credentials preflight and access to the shared
`solarsys-dev` Cloud SQL instance. `srv-mock` must remain fully operational
without Google Cloud credentials or database connectivity.

## Deployment configuration

Firebase must receive the environment as deployed Functions runtime
configuration; setting a variable only in the shell that launches
`firebase deploy` is not sufficient.

Add project-specific, non-secret Functions parameter files:

```text
functions/.env.dev
  SOLARSYS_ENVIRONMENT=dev

functions/.env.prod
  SOLARSYS_ENVIRONMENT=prod
```

The existing deployment scripts already select the explicit Firebase aliases:

```powershell
firebase deploy --project dev --non-interactive --force
firebase deploy --project prod --non-interactive --force
```

Firebase loads `.env.dev` or `.env.prod` according to that selected alias and
provides the value to `defineString` at deployment and runtime. Keep these files
limited to non-secret configuration and commit them. Future database passwords
must use `defineSecret`, not these files.

Add `scripts/validate-deployment-environment.mjs`. It accepts an alias, expected
project ID, and expected environment; reads `.firebaserc` and the matching
`functions/.env.<alias>` file. It accepts only these complete argument tuples:

- `dev solarsys-dev dev`
- `prod solarsys-prod prod`

It exits nonzero when:

- the alias is absent or maps to another project;
- `SOLARSYS_ENVIRONMENT` is absent, duplicated, or differs from the expected
  value;
- the value is `local-mock` or `local-sql`; or
- an argument is missing or unsupported.

Use npm lifecycle pre-scripts so validation runs automatically:

```json
{
  "predeploy:dev": "node scripts/validate-deployment-environment.mjs dev solarsys-dev dev",
  "predeploy:prod": "node scripts/validate-deployment-environment.mjs prod solarsys-prod prod"
}
```

Keep the existing `deploy:dev` and `deploy:prod` commands unchanged. npm runs
their matching pre-scripts before Firebase deployment. The runtime tuple
validation remains mandatory because a developer can bypass npm and invoke the
Firebase CLI directly.

| Script | Firebase alias | Project ID | Required value |
|---|---|---|---|
| `deploy:dev` | `dev` | `solarsys-dev` | `dev` |
| `deploy:prod` | `prod` | `solarsys-prod` | `prod` |

Do not allow `local-mock` or `local-sql` in either deployment script. Do not
introduce a default Firebase project alias.

## Implementation checklist

### Backend contract and implementations

- [x] Move the current `api()` implementation to
      `functions/src/api/mock/mock-api.ts` and rename it `mockApi()`.
- [x] Leave `BackendApi` in `functions/src/api/api.ts`.
- [x] Add the exact `BackendAuth` and `BackendApiFactory` types to `api.ts`.
- [x] Declare both factories as `BackendApiFactory`.
- [x] Add `functions/src/api/sql/sql-api.ts`.
- [x] Implement every `BackendApi` method in the SQL stub with an explicit
      `unimplemented` error and the stable message specified above.
- [x] Preserve the current mock delay, abort handling, data, filtering, sorting,
      counting, and pagination behavior.
- [x] Use dynamic provider imports; do not import either implementation at
      `index.ts` module scope.

### Environment selection

- [x] Add `BackendEnvironment`, `backendEnvironment`, and
      `resolveBackendEnvironment()` with the exact names and values above.
- [x] Read the parameter only during request handling.
- [x] Validate all four environment/emulator/project tuples.
- [x] Log invalid configuration details and return the stable
      `failed-precondition` error.
- [x] Map `local-mock` to a lazy `mockApi` factory importer in its environment tuple.
- [x] Map `local-sql`, `dev`, and `prod` to lazy `sqlApi` factory importers in
      their environment tuples.
- [x] Invoke each callable operation exactly once with the selected API.
- [x] Keep all callable exports thin and free of provider-selection logic.
- [x] Use the exact implementation-neutral error log and fallback error.

### Local scripts

- [x] Add `local-mock` and `local-sql` aliases mapped to `solarsys-dev`.
- [x] Add committed `functions/.env.local-mock` and
      `functions/.env.local-sql`.
- [x] Add `scripts/start-local-backend.mjs` with the allowlist, lifecycle, signal,
      and exit-code behavior specified above.
- [x] Add `npm run srv-mock`.
- [x] Add `npm run srv-sql`.
- [x] Make `npm run srv` invoke `npm run srv-mock`.
- [x] Preserve all current emulator startup, readiness, seed, persistence, and
      shutdown behavior in the shared orchestrator.
- [x] Confirm `srv-mock` requires no SQL Server or Google Cloud database access.
- [x] Confirm `srv-sql` selects the SQL stub and receives `unimplemented` from
      every callable.

### Deployment

- [x] Add committed `functions/.env.dev` with the `dev` value.
- [x] Add committed `functions/.env.prod` with the `prod` value.
- [x] Add `scripts/validate-deployment-environment.mjs` with the exact validation
      rules above.
- [x] Add `predeploy:dev` and `predeploy:prod` lifecycle scripts.
- [x] Preserve explicit `--project dev` and `--project prod` deployment scripts.
- [x] Confirm runtime validation rejects both local values outside the emulator,
      even when npm preflight is bypassed.
- [x] Do not deploy this intermediate step while `sqlApi()` is still a stub.

### Documentation and validation

- [x] Update `.github/instructions/api.instructions.md` after implementation to
      describe the provider selection and deployed SQL-only invariant.
- [x] Update `documentation/firebase-environments-and-deployment.md` with the
      four backend values and the two local commands.
- [x] Run `npm --prefix functions run build`.
- [x] Start `npm run srv-mock` and verify `getApplicationMetadata`,
      `getDashboardCounts`, and `queryDashboard` still return the existing mock
      results for the same valid requests.
- [x] Start `npm run srv-sql` and verify `getApplicationMetadata`,
      `getDashboardCounts`, and `queryDashboard` each return callable status
      `UNIMPLEMENTED` and message
      `SQL-backed API is not implemented`, rather than empty data or `INTERNAL`.
- [x] Verify missing, unknown, emulator-inconsistent, and project-inconsistent
      values log the configuration and return callable status
      `FAILED_PRECONDITION` with message
      `Backend environment configuration is invalid`.
- [x] Verify emulator startup logs show `.env.local-mock` for `srv-mock` and
      `.env.local-sql` for `srv-sql`.
- [x] Run both deployment preflight commands directly and verify exit code zero;
      do not run either Firebase deployment.
- [x] Temporarily provide each preflight an incorrect expected value and verify
      a nonzero exit code, then leave the files with their specified values.

## Implementation summary

Implemented on December 29, 2026:

- Split the backend contract from its implementations. `api.ts` now contains
  only `BackendApi`, `BackendAuth`, and `BackendApiFactory`; the existing mock
  behavior moved unchanged to `mock/mock-api.ts`, and `sql/sql-api.ts` provides
  the complete SQL stub with stable `unimplemented` errors.
- Added request-time `SOLARSYS_ENVIRONMENT` resolution and strict validation of
  the environment, emulator state, and Firebase project tuple. Invalid
  configurations log their non-secret details and return the stable
  `failed-precondition` error.
- Added lazy API factory importers to the validated environment tuples:
  `local-mock` imports `mockApi`, while `local-sql`, `dev`, and `prod` import
  `sqlApi`. The shared callable handler awaits the selected importer; callable
  exports remain transport and validation boundaries.
- Added the `local-mock` and `local-sql` Firebase aliases and committed
  non-secret `.env` files for all four environments, with exact root
  `.gitignore` exceptions so those four files remain tracked while other dotenv
  files stay ignored.
- Added the shared local backend orchestrator and the public `srv-mock` and
  `srv-sql` commands. `srv` now delegates to `srv-mock`; both explicit commands
  preserve port cleanup, Functions build, persisted emulator import/export,
  readiness checks, local seeding, failure propagation, and signal forwarding.
- Added deployment-environment preflight validation and npm lifecycle hooks
  without changing either Firebase deployment command. No deployment was run
  because the SQL implementation remains a stub.
- Updated the API instructions and Firebase environment documentation to record
  the provider-selection contract and deployed SQL-only invariant.

Validation completed:

- `npm --prefix functions run build` passed.
- Both valid deployment preflight tuples exited successfully, while unsupported
  expected-value tuples exited nonzero.
- `srv-mock` loaded `.env.local-mock`; all three callables returned the existing
  mock result shapes.
- `srv-sql` loaded `.env.local-sql`; all three callables returned callable
  `UNIMPLEMENTED` with `SQL-backed API is not implemented`.
- Missing/empty, unknown, emulator-inconsistent, and project-inconsistent
  configurations logged their tuple details and returned callable
  `FAILED_PRECONDITION` with
  `Backend environment configuration is invalid`.
- Both local environment values were rejected when evaluated outside the
  emulator.
- All emulator processes used for validation were stopped afterward, and the
  existing unrelated `emulator-data/auth_export/accounts.json` change was not
  modified.

## Deferred Cloud SQL milestone

The following work is deliberately deferred:

- Database schema and migrations.
- SQL driver and connection pooling.
- Cloud SQL Node.js Connector and Cloud SQL credentials.
- Local developer authentication through Google Application Default Credentials.
- IAM and network access to the shared `solarsys-dev` Cloud SQL instance.
- Safe shared-development data and migration workflows.
- Replacing the SQL stub methods with real queries.

That milestone must preserve the selection contract established here:
`local-mock` remains independent of SQL and Google Cloud database access;
`local-sql` and `dev` use the shared `solarsys-dev` Cloud SQL instance; and
`prod` uses the `solarsys-prod` Cloud SQL instance. All three SQL environments
use the same `BackendApi` SQL implementation with environment-specific
connection configuration.
