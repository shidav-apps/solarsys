# Step 04: SQL Server access for local, dev and production

## Status and objective

This is an implementation plan; application code has not been implemented or
deployed. The cloud setup completed during planning is recorded below. Add
read-only SQL Server access to the existing Firebase callable backend, using
the earlier Kysely proof of concept as architectural inspiration. Make the
same SQL implementation work in the local emulator's `local-sql` mode and in
deployed `dev` and `prod`. Only the environment-specific connection settings,
secret and runtime identity differ; do not create a separate production API.

The first implementation is deliberately a proof of concept: read real call
type reference data from SQL and combine it with explicitly synthetic data to
satisfy the existing API. It is not a correct mapping of the business
database. A database specialist will replace the provisional schema and
mapping later. Do not add migrations, change the database schema, write test
data, or perform database mutations in this milestone.

Firebase Functions remain the only transport. The client continues to use the
existing callable API and models, without importing SQL code or receiving
database credentials.

## Environment and production boundaries

| Environment | Backend in this milestone | Database |
| --- | --- | --- |
| `local-mock` | Existing mock; no Google or SQL access required | None |
| `local-sql` | SQL-backed proof of concept in the Functions emulator | Shared dev SQL Server |
| `dev` | The same SQL-backed proof of concept in deployed Functions | Shared dev SQL Server |
| `prod` | The same SQL-backed proof of concept, after production release approval | Production SQL Server |

Keep the existing validated environment/project/emulator tuples and lazy
provider imports. Do not add a separate transport, switch deployed environments
to mock, introduce a local database, or fall back from SQL to mock on failure.
SQL dependencies must not initialize in `local-mock`.

The existing synchronous `BackendApiFactory` signature stays unchanged.
`sqlApi(auth, signal)` must synchronously throw
`HttpsError('unauthenticated', 'Authentication required')` when `auth` is
absent, before returning an API object or initializing SQL. Any authenticated
Firebase user may read the data exposed by these API methods; do not require
additional roles, claims or an allowlist. This applies to every SQL environment,
including `prod`; do not change mock authentication behavior. SQL connection
setup remains asynchronous and lazy inside the returned methods.

Use the same SQL methods and mapping in `local-sql`, `dev` and `prod`; select
the connection configuration after validating the environment and project.
Production must never inherit dev connection settings, password, secret project
or service account. A database or login name may coincide across environments
only when independently confirmed for each target. Missing or mismatched
configuration fails explicitly. The proof-of-concept mapping includes
synthetic data, so production deployment and exposure require a separate
explicit release decision; this is an operational release gate, not a separate
production implementation.

## Target architecture

```text
Angular
  -> Firebase callable / existing validation and handler
    -> validated environment -> lazy BackendApi factory
      -> mock API (unchanged), or
      -> SQL API: require Firebase auth at factory creation
        -> application-facing SQL data service
          -> Kysely typed SQL Server queries
            -> shared Tarn pool -> Tedious
              -> Cloud SQL Connector -> selected SQL Server
```

Follow the intent of the earlier proof of concept: a typed schema, a Kysely
database object and a focused data-service layer that translates persistence
data to application-facing data. Unlike that proof of concept, support only SQL
Server and do not build PostgreSQL portability or a generic database framework.
The API and application models must not expose Kysely, Tedious, SQL tables, or
database-specific connection details. A future Firestore implementation should
be able to implement `BackendApi` without consuming the SQL data service.

Suggested responsibilities under `functions/src/api/sql/`:

- `sql-api.ts`: factory authentication, abort checks and delegation for the
  three existing API methods.
- `db-schema.ts`: minimal Kysely types for the one verified source table.
- `sql-connection.ts`: environment-specific configuration, Secret Manager
  access, connector, pool and Kysely lifecycle. No work occurs on module import.
- `sql-data.service.ts`: bounded read-only reference-data query, validation and
  SQL-to-domain translation; no HTTP or callable concerns.
- A small, clearly named proof-of-concept dataset/mapping module: combine the
  SQL reference options with the existing validated synthetic fixture. Keep
  the provisional mapping separate so the specialist can replace it.

Names may be adjusted to fit existing conventions; do not introduce extra
abstraction layers merely for their own sake. Extract the existing pure
dashboard filtering, sorting, counting and pagination logic from
`api/mock/dashboard-query.ts` into a shared API helper if both providers need
it. Preserve mock behavior, including its continuation tokens; do not make SQL
depend on the mock API factory or its simulated delay.

## Dependencies and configuration

- Add compatible, supported versions of `kysely`, `tedious`, `tarn`,
  `@google-cloud/cloud-sql-connector`, and `@google-cloud/secret-manager` to
  `functions/package.json`; update its lockfile with npm. Add only any types
  genuinely required by the installed versions. Verify Node 24, Kysely's
  `MssqlDialect`, strict TypeScript and the existing module configuration.
- Use non-secret typed parameters in the existing alias-specific Functions
  `.env` files: `SOLARSYS_SQL_INSTANCE`, `SOLARSYS_SQL_DATABASE`,
  `SOLARSYS_SQL_USER` and `SOLARSYS_RUNTIME_SERVICE_ACCOUNT`. Reuse these exact
  names in runtime validation and deployment preflight. `local-sql` and `dev`
  target the dev project; `prod` targets the production project. Mock mode
  must not require SQL parameter values.
- The verified dev target is `solarsys-dev:me-west1:solarsydev`, database
  `OradSolar`, and SQL login `sqlserver`. The verified production instance is
  `solarsys-prod:me-west1:solarsysprod`. The owner confirmed production uses
  the same database name and schema as dev, on its own instance. A read-only
  connection check verified that production also uses the `sqlserver` login
  and that the production password secret works with `OradSolar`. Both instances
  have public IPs, but their addresses must not be embedded in source. Cloud
  SQL Connector provides the authenticated encrypted connection.
- The password is the enabled latest version of Secret Manager secret
  `SOLARSYS_SQL_PASSWORD` in the matching project. Never put its value, an
  encoded value, a service-account key, or credentials in source, environment
  files, command lines, logs, test fixtures or this document.
- The dev administrator login was selected for this proof of concept; it is
  broader than necessary. Arrange a dedicated least-privilege read-only SQL
  login before broader use. Since the earlier password was exposed during
  troubleshooting, rotate it and update the secret before broader use. These
  administrative changes require appropriate approval and are not validation
  database writes.

### Secret access and identity

Use the Secret Manager client directly, **only during SQL initialization**,
with Application Default Credentials (ADC). This is a deliberate exception to
the existing general `defineSecret` guidance: Firebase's Functions emulator
resolves bound secrets before starting a function runtime, including for a
mock invocation. Binding the SQL secret to the shared callable exports would
therefore make mock operation attempt Google secret access. Update the
deployment documentation to explain this narrowly scoped exception; continue
using `defineSecret` for unrelated secrets where appropriate. Do not bind the
SQL secret unconditionally to the callables or use a fake local secret.

Derive the secret resource from the validated effective project:
`projects/<project-id>/secrets/SOLARSYS_SQL_PASSWORD/versions/latest`. Read it
once per successful SQL initialization, reject missing or empty payloads, and
keep the value only in memory. An existing process/pool keeps the password it
started with; document that rotation requires restarting local emulators and
restarting/redeploying the affected runtime so new processes fetch the new
version. Never log the response, payload or unfiltered connection errors.

- A local SQL developer signs in once using
  `gcloud auth application-default login`; refresh or repeat when credentials
  expire or are revoked. ADC is distinct from Firebase CLI login and contains
  locally sensitive credentials. No downloaded service-account key or
  `GOOGLE_APPLICATION_CREDENTIALS` is required.
- Grant each SQL developer narrowly scoped `roles/cloudsql.client` on the dev
  project and `roles/secretmanager.secretAccessor` on this secret, or equivalent
  minimum permissions. Mock-only developers need neither permission nor ADC.
- The deployed Functions use their project's dedicated runtime account, not
  the deployer account. Google automatically supplies that identity through
  ADC; no developer signs in or supplies a service-account key at runtime.
- Cloud SQL Connector IAM access and SQL Server login authentication are
  separate requirements. Do not confuse Google sign-in with Firebase user
  authentication or with SQL Server authorization.

## Runtime accounts and Functions changes

The following infrastructure was created and its IAM bindings verified during
planning; it is not yet attached to the deployed Functions:

| Project | Dedicated Functions runtime account |
| --- | --- |
| `solarsys-dev` | `solarsys-functions@solarsys-dev.iam.gserviceaccount.com` |
| `solarsys-prod` | `solarsys-functions@solarsys-prod.iam.gserviceaccount.com` |

In each project, the runtime account has `roles/cloudsql.client` at project
scope and `roles/secretmanager.secretAccessor` on that project's
`SOLARSYS_SQL_PASSWORD` secret only. The matching
`github-deployer@<project-id>.iam.gserviceaccount.com` has
`roles/iam.serviceAccountUser` on the dedicated runtime account. The Cloud SQL
Admin and Secret Manager APIs are enabled in both projects, and both password
secrets have enabled versions. A separate read-only `SELECT 1` verified the
production password, login and database connection; schema compatibility
remains to be independently verified.

The existing deployed `emulatorHealth` functions still use their projects'
default Compute service accounts. Do not modify those deployed functions
directly. Instead, implement the following with the SQL work:

1. Define `SOLARSYS_RUNTIME_SERVICE_ACCOUNT` as a Firebase `defineString`
   parameter and pass the parameter expression as the `serviceAccount` option
   on each of the three callable exports in `functions/src/index.ts`. Keep the
   existing region, instance limits, callable names and transport. Scope the
   option to these callables rather than implicitly changing unrelated future
   Functions. Do not call `.value()` during module initialization.
2. Set the appropriate non-secret account value in `functions/.env.dev` and
   `functions/.env.prod`. Supply the dev account value in both local alias
   files if needed for parameter discovery; the emulator must continue using
   the developer's ADC for SQL rather than impersonating this account. Verify
   `local-mock` still needs no Google credentials or SQL configuration.
3. Configure the SQL parameters in `functions/.env.local-sql`,
   `functions/.env.dev` and `functions/.env.prod`. Use the verified instance
   names above, the `OradSolar` database and `sqlserver` login in both
   environments. Do not commit placeholder values or secrets.
   Keep the existing environment/project/emulator tuple validation; also
   reject a SQL instance belonging to the wrong project and reject empty or
   invalid SQL parameters before retrieving a secret or connecting.
4. Ensure the Node 24 runtime and existing Functions builds include the new
   production dependencies. Once actually deployed, inspect each callable's
   active revision to confirm the dedicated account is in use. Merely creating
   the accounts and bindings does not switch existing or new Functions.
5. Verify the approved SQL login's actual permissions separately from Cloud
   IAM. Prefer a dedicated read-only SQL user; the Cloud SQL Client role alone
   neither grants nor restricts database-level SQL permissions.

## Deployment workflow changes

- Preserve the existing keyless GitHub Actions Workload Identity Federation,
  per-project `github-deployer` accounts, branch/environment mapping and
  non-secret GitHub variables. The SQL password remains solely in each
  project's Secret Manager; do not add a GitHub secret or service-account key.
- Extend `scripts/validate-deployment-environment.mjs` and the existing
  `predeploy:dev` / `predeploy:prod` scripts to validate exactly one nonempty
  value for each required non-secret parameter, the matching Firebase alias,
  environment, project, approved instance connection name and dedicated
  runtime account. Add the confirmed database/login values to the preflight's
  per-environment allowlist and compare the `.env` values against it. Reject
  duplicates, missing values, placeholders and cross-project combinations
  before any deployment.
- Update `.github/workflows/firebase-deploy.yml` to run the corresponding
  existing predeploy check after each environment's build and before Google
  authentication/deployment, so a mismatch fails early. The npm deploy command
  also invokes its existing `predeploy` lifecycle check; keep that protection
  for local deployments. The checks must not read secret values or require SQL
  connectivity. Do not grant the GitHub deployer permission to read the password.
- Keep `deploy-dev` and `deploy-prod` targeting their existing separate GitHub
  environments. Deployment approval and production safety controls must be
  confirmed before promotion; the current workflow can deploy automatically on
  a branch push, so never push a deployment branch as a validation shortcut.
  If a release is not approved, do not promote it; arrange an enforceable
  approval gate with the owner before relying on independent automated
  production pushes. Do not imply that GitHub currently requires approval.
- Preserve the existing `--force` deployment behavior: removed Functions may
  be deleted. Review the intended deletions, including the old
  `emulatorHealth`, before an approved deployment. No deployment is authorized
  merely by completing this plan or implementation.
- After approved deployment, verify the live revisions' runtime identities and
  perform only the owner-approved, read-only smoke tests for that environment.
  Never print secret values or SQL rows in CI output.

## Connection and resource lifecycle

- Lazily create one connector and one bounded Kysely/Tarn pool **per running
  Functions process**, not one per request and not one globally across
  instances. Use a single shared initialization promise for concurrent calls.
  Fetch the secret and configure the connector only after environment and auth
  checks succeed.
- Use pool `min: 0`, `max: 2`, a 15-second pool acquisition timeout, a
  10-second SQL connection timeout, a 20-second SQL request timeout, and a
  30-second idle timeout. Verify these settings against the installed driver
  APIs and test their behavior. Each separately scaled callable instance and each
  developer has its own pool; `maxInstances: 10` on three callables can
  multiply database connections. Review each target instance's capacity and
  platform scaling behavior before its deployment.
- Use the connector-provided Tedious options as documented for the installed
  connector version; do not blindly override encryption settings or copy the
  earlier proof of concept's `trustServerCertificate` setting. If the instance
  additionally requires native SQL TLS, configure and verify that separately.
- On initialization failure, close partially created resources, clear the
  failed initialization promise, surface the error, and allow a later request
  to retry. Handle broken pooled connections without destroying healthy
  concurrent requests. Do not retry indefinitely.
- Provide one idempotent cleanup path for orderly process shutdown and focused
  checks. Destroy the Kysely pool before closing the connector. Do not rely on
  shutdown hooks always running in a managed runtime, register repeated hooks,
  or close shared resources at the end of each request.
- Respect the existing abort signal before starting work and after awaited
  work; use driver-supported per-request cancellation only if it can be done
  safely. Cancelling one caller must not tear down the shared pool or another
  caller's query.

## Proof-of-concept data and API behavior

The only real source fields in this milestone are
`dbo.Callings_Types.Service_Call_Code` and
`dbo.Callings_Types.Service_Call_Description`. Schema inspection confirmed
non-null `char` columns; a read-only aggregate check found 40 rows, 40 distinct
trimmed codes and no blank code/description in **dev** at planning time. The
owner confirmed the production schema matches dev, but its schema, contents and
data exposure have not been independently verified. Before production use,
obtain approval for a read-only schema/connection check and confirm the same
table and columns are compatible. Data may change; the implementation must not
rely on the dev counts.

1. Select at most 101 rows with a stable SQL ordering using Kysely. Trim the
   fixed-width strings, validate nonempty string codes and descriptions,
   reject duplicate normalized codes, and fail explicitly if the result is
   empty or exceeds 100 rows. Do not silently discard rows or invent substitutes.
   Sort the validated options by code using JavaScript string code-unit order
   in application code; do not use locale-dependent ordering.
2. Map each normalized code to `ReferenceOption.id` and its description to
   `ReferenceOption.label`. This is the only real business data returned.
3. Use the existing validated, synthetic mock metadata and dashboard rows for
   all other fields. Replace metadata `callTypes` with those SQL options and
   replace `diagnoses` with one clearly labeled synthetic diagnosis per call
   type: ID `poc-diagnosis:<code>`, label `אבחון לדוגמה`, and `callTypeId`
   equal to that code. In stable fixture order, assign each synthetic dashboard
   row a call type and its matching diagnosis round-robin from the sorted
   options. Preserve all other fixture references and fields.
4. Build metadata, counts and dashboard results from this same deterministic
   dataset construction. Validate reference consistency: every row's call type
   is in metadata, every diagnosis belongs to its row's call type, and all
   remaining site/customer/region/technician references remain consistent.
   Counts, filters, sorting, date handling and pagination use the existing
   dashboard semantics. Do not add simulated mock latency to SQL.
5. Real reference values may change between calls or instances. Compute a
   dataset revision as the lowercase SHA-256 hex digest of the UTF-8 bytes of
   `JSON.stringify(options.map(({ id, label }) => [id, label]))`, with the
   options in the code-unit order above. Wrap each non-null shared dashboard
   continuation for SQL as URI-encoded JSON with exactly the fields
   `{ version: 1, revision, continuation }`, where `continuation` is the
   unchanged shared helper token. Reject malformed SQL envelopes with
   `HttpsError('invalid-argument', 'Invalid dashboard continuation')`. If the
   revision differs on a subsequent page, throw
   `HttpsError('failed-precondition', 'Dashboard data changed; restart query')`
   rather than returning inconsistent pages. Keep tokens opaque and
   query-specific; preserve existing mock tokens. Do not promise snapshot
   consistency across independent requests when the SQL source changes.

No diagnosis, dashboard call, site, customer, technician, status, date, count or
relationship in this proof of concept represents actual business records.
Make this limitation prominent in implementation documentation. Do not commit
the SQL-derived reference values, customer records or query results.

## Local startup

- Preserve `npm run srv` / `npm run srv-mock` and the existing
  `npm run srv-sql` environment aliases, Auth/Functions/Storage emulators,
  persisted emulator data and seeding. Do not weaken the seed runner's
  emulator/project guards or its rejection of `GOOGLE_APPLICATION_CREDENTIALS`.
- For `srv-sql` only, check usable ADC before starting the emulator; if absent
  or expired, fail with an actionable instruction to run
  `gcloud auth application-default login` and retry. Do not print tokens or
  automatically download keys. Report missing Cloud SQL/secret access clearly
  when the SQL request initializes. Do not ask for Google login in mock mode.
- Preserve the existing startup behavior unless an intentional change is
  separately agreed. Note that the current startup script runs `npm run kill`
  on emulator ports: in a shared environment, obtain approval before running
  it if it could interrupt another user's processes.
- The Auth emulator's seeded user must be signed in for local SQL calls;
  Google ADC alone does not authenticate a callable request.

## Security and failure behavior

The owner chose to allow any authenticated Firebase user to read the data
exposed by these methods in all SQL environments. Do not add a role check or
user allowlist. Unauthenticated users must be rejected. Check each project's
sign-up settings and document the resulting exposure: anyone who can obtain
an account or use the temporary test credentials can access that data.
Application user authentication is separate from the automatic Google runtime
identity. Deployment and production use still require the approvals described
above.

Use parameterized Kysely queries; never interpolate untrusted values into SQL.
Although only reference data is currently read, the provisional dev
administrator login can write: code-level read-only behavior is not a
substitute for a read-only database principal. Confirm the production login's
privileges separately.

Propagate `HttpsError` values through the existing handler. Categorize
configuration, permission, connection, timeout, invalid-source-data and query
failures in server logs without secret values, SQL result rows, user data or
raw driver errors that might contain them. Use
`HttpsError('failed-precondition', 'SQL configuration is invalid')` for invalid
SQL configuration and `HttpsError('failed-precondition',
'SQL reference data is invalid')` for invalid source data. Map recognized
database timeouts to `HttpsError('deadline-exceeded', 'Database request timed out')`;
map other secret, connection and query failures to the existing generic
`HttpsError('internal', 'Unable to complete request')`. Preserve existing
request-validation errors. Never return empty success-shaped responses or
silently switch to mock.

## Implementation checklist

- [x] Create and verify separate dev and production runtime accounts, Cloud SQL
      Client grants, secret-specific access and deployer act-as grants.
- [x] Create the production password secret and enable its Secret Manager API.
- [x] Confirm that the production database name and schema match dev while the
      SQL instances remain separate.
- [x] Verify the production SQL login, password secret and database with a
      read-only `SELECT 1`.
- [ ] Independently verify production schema compatibility and review the
      exposure resulting from each project's sign-up settings.
- [x] Confirm that any authenticated user may read the exposed SQL data.
- [ ] Review the synthetic proof-of-concept mapping before either environment
      is deployed.
- [ ] Add and lock the SQL/Secret Manager dependencies; build against Node 24.
- [ ] Implement the minimal schema, lazy connector/pool and data service;
      verify concurrent initialization, bounded resources, cleanup and retry
      after initialization failure.
- [ ] Implement SQL factory authentication with the same SQL implementation in
      every SQL environment; keep the factory synchronous and mock unchanged.
- [ ] Configure the callable runtime account and non-secret SQL settings for
      each alias; enforce project/environment/instance/account isolation.
- [ ] Extend predeploy validation and the GitHub workflow; preserve keyless
      deployer authentication and the current `--force` behavior.
- [ ] Implement the bounded reference query, deterministic provisional mapping
      and shared dashboard behavior, including SQL continuation revision checks.
- [ ] Add SQL-only ADC startup guidance without affecting mock or seed safety.
- [ ] Update `documentation/firebase-environments-and-deployment.md` and
      `.github/instructions/api.instructions.md` to reflect the implemented
      environments, callable authentication, runtime identities, deployment
      checks, secret-access exception, synthetic data, administrator-login risk
      and setup/rotation procedure.
- [ ] Run the validation checklist below and record outcomes without recording
      secrets or real SQL data.
- [ ] Obtain explicit approval, approved access controls and verified target
      settings before each deployment; do not assume production is approved.

## Validation checklist

Use existing tooling and focused non-component checks. Do not create
`.spec.ts` files or component tests. All database checks must be `SELECT` only.
Do not run the port-killing local startup against shared processes without
approval.

For authenticated end-to-end testing, use the temporary user
`kobi@hari.com`. Its password is in
[emulator-users.ts](../../functions/src/seeding/emulator-users.ts). The owner
has created corresponding local and remote test users; use them only for the
approved environment and tests. Do not copy the password into new files,
command-line arguments, logs, screenshots or test reports. Remove the temporary
users after testing.

- [ ] Run `npm --prefix functions run build`; run the relevant existing checks
      for affected code and a suitable application build if shared contracts
      change. Do not install dependencies except following the manifest update.
- [ ] With no Google credentials or SQL permissions, verify `local-mock`
      starts and all existing callable behavior still works without Secret
      Manager or Cloud SQL access. No unconditional secret binding is present.
- [ ] Verify missing/expired ADC gives actionable `srv-sql` guidance; valid ADC
      plus insufficient secret or Cloud SQL permission fails explicitly, with
      no secrets in output. Confirm seed safety guards remain effective.
- [ ] Verify unauthenticated SQL factory calls throw before returning an object
      and before any secret/SQL access; authenticated mock behavior is unchanged.
      Verify dev/prod select the same SQL factory and mapping but different
      validated connection, secret project and runtime account values.
- [ ] Verify missing, duplicate, malformed and cross-project deployment
      parameters fail preflight for both environments; valid approved tuples
      pass. Verify the workflow invokes the correct predeploy check and
      preserves WIF, without performing a deployment or accessing a secret.
- [ ] With authorized ADC and a signed-in Auth emulator user, exercise all
      three local SQL callables. Confirm real call-type options are returned,
      other fields are synthetic, models are valid and references match.
- [ ] Check empty, blank, duplicate and oversized reference datasets using
      controlled in-memory inputs or stubs, not database writes. Check filtering,
      ordering, counts, pagination, invalid continuations and a source change
      between pages. Confirm unchanged mock results and tokens.
- [ ] Exercise simultaneous calls, failed initialization followed by recovery,
      connection/query failure, timeout, cancellation and cleanup with focused
      fakes or safe read-only checks. Confirm no request destroys another's pool.
- [ ] After explicit approval only, deploy to dev and repeat authenticated and
      unauthenticated callable checks using the deployed runtime identity.
      Verify dev permissions and approved exposure controls.
- [ ] Only after separate production approval, confirmed production settings,
      read-only schema compatibility checks and acceptance of the synthetic
      mapping, deploy to production and repeat the approved, read-only smoke
      tests. Confirm each callable's active production runtime identity.
