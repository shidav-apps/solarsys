# Firebase environments and deployment

## Purpose and status

This document records the Firebase environment, local development, and
deployment architecture completed on December 17, 2026. It is the durable
reference for developers and coding agents working on SolarSys.

The implementation is complete and has successfully deployed the same
application structure to separate development and production Firebase
projects.

## Repository structure

The Git repository root and application workspace are different directories:

```text
solarsys/
├── .github/
│   └── workflows/
│       └── firebase-deploy.yml
└── solarsys-ws/
    ├── angular.json
    ├── firebase.json
    ├── .firebaserc
    ├── storage.rules
    ├── package.json
    ├── emulator-data/
    ├── functions/
    └── projects/main-app/
```

Important consequence: GitHub workflow files must remain under the repository
root [`.github/workflows/`](../../.github/workflows/), while workflow shell commands
run from the [`solarsys-ws/`](../) workspace.

## Environment model

SolarSys has three application modes and two remote Firebase projects:

| Application mode | Angular configuration | Firebase target | Uses emulators |
| ---------------- | --------------------- | --------------- | -------------- |
| Local | `local` | Development project identity | Yes |
| Development | `development` | `solarsys-dev` | No |
| Production | `production` | `solarsys-prod` | No |

Remote project data:

| Property | Development | Production |
| -------- | ----------- | ---------- |
| Project ID | `solarsys-dev` | `solarsys-prod` |
| Project number | `171199085972` | `361915237419` |
| Functions region | `me-west1` | `me-west1` |
| Default Storage bucket | `solarsys-dev.firebasestorage.app` | `solarsys-prod.firebasestorage.app` |
| Storage location | `ME-WEST1` | `ME-WEST1` |
| Hosting site | <https://solarsys-dev.web.app> | <https://solarsys-prod.web.app> |

The public Firebase Web SDK configurations live in:

- [`environment.ts`](../projects/main-app/src/environments/environment.ts)
  for local development.
- [`environment.development.ts`](../projects/main-app/src/environments/environment.development.ts)
  for remote development.
- [`environment.production.ts`](../projects/main-app/src/environments/environment.production.ts)
  for production.

Firebase Web API keys and app identifiers are public client configuration, not
server credentials. Private service-account keys, passwords, and production
data must never be added to these files.

[`environment.model.ts`](../projects/main-app/src/environments/environment.model.ts)
uses a discriminated type so deployable `dev` and `prod` environments cannot
enable emulators. [`angular.json`](../angular.json) replaces the
environment file for development and production builds. Production remains the
default `ng build` configuration.

## Shared Firebase structure

[`firebase.json`](../firebase.json) is the shared source of truth
for both remote projects. It declares:

- Second-generation Cloud Functions from [`functions/`](../functions/).
- Firebase Hosting from `dist/main-app/browser`.
- Single-page application rewrites to `index.html`.
- Revalidation of the application shell for extensionless routes and
  `index.html`; deployable bundles use content-hashed filenames.
- Cloud Storage rules from [`storage.rules`](../storage.rules).
- Email/password Firebase Authentication.
- Local Auth, Functions, and Storage emulators.

The file contains no development or production project ID. Project selection is
always explicit through [`.firebaserc`](../.firebaserc):

```json
{
  "projects": {
    "dev": "solarsys-dev",
    "prod": "solarsys-prod"
  }
}
```

There is intentionally no `default` alias. Commands and automation must use
`--project dev` or `--project prod` to avoid deploying to an implicit target.

The current Storage rules deny all client reads and writes. Do not loosen them
until application-specific authorization rules are designed.

## Angular Firebase integration

Reusable Firebase setup lives under
[`projects/main-app/src/lib/firebase/`](../projects/main-app/src/lib/firebase/).
It provides feature builders for Authentication, Functions, Storage, and
Firestore.

The application currently registers:

- Firebase Authentication.
- Cloud Functions in `me-west1`.
- Cloud Storage.

Firestore support exists in the reusable layer but is not currently registered
by the application.

The authentication UI lives under
[`projects/main-app/src/app/auth/`](../projects/main-app/src/app/auth/).
It supports:

- Email/password account creation.
- Sign-in.
- Sign-out.
- Restored authentication state.
- User-facing validation and Firebase error messages.

Email/password Authentication is enabled in both remote projects.

## Cloud Functions

[`functions/src/index.ts`](../functions/src/index.ts) sets global
Functions options:

```ts
setGlobalOptions({region: "me-west1", maxInstances: 10});
```

The source exports three callable Functions: `getApplicationMetadata`,
`getDashboardCounts`, and `queryDashboard`. `functions/src/index.ts` resolves
`SOLARSYS_ENVIRONMENT` per request and dynamically selects the backend
implementation:

| `SOLARSYS_ENVIRONMENT` | Runtime | Implementation |
| --- | --- | --- |
| `local-mock` | Functions emulator (`solarsys-dev`) | `mockApi(auth, signal)` |
| `local-sql` | Functions emulator (`solarsys-dev`) | `sqlApi(auth, signal)` |
| `dev` | Deployed `solarsys-dev` | `sqlApi(auth, signal)` |
| `prod` | Deployed `solarsys-prod` | `sqlApi(auth, signal)` |

`mockApi` uses the fixed synthetic fixture under `functions/src/api/mock`.
The SQL implementation requires a Firebase-authenticated user before opening
SQL resources. Any authenticated user can read the exposed data; there are no
additional role or allowlist checks. Inputs are validated at the callable
boundary. Cancellation is cooperative and does not replace stale-response guards.

**Proof of concept:** call types, sites, associated customers, addresses, and
uniquely matched site areas come from SQL. Dashboard calls, their assignment to
sites, diagnoses, counts, and other relationships are synthetic and do not
represent real service activity. A missing customer or missing/ambiguous area
uses an explicitly labelled example value; a customer with no name is labelled
unknown. Missing addresses stay blank and contacts are not exposed. The existing
metadata contract lists customers through their sites, not customers without
sites. The same mapping is used in each SQL environment. Continuations detect
changes to mapped reference data between pages, but independent requests and
the reference queries within them are not a database snapshot.

The Kysely schema describes every column of the four currently queried tables
as verified in dev and production. Those types do not change which columns the
API reads or exposes.

Email/password account creation is enabled in both projects. Anyone who can
create an account or use the temporary test credentials can access the exposed
SQL-backed data. Review this exposure before broader use.

The old deployment-test callable `emulatorHealth` is removed from source and
the existing `--force` scripts delete it when it is still deployed.
Changes are not deployed automatically from the working tree.

The Functions runtime is Node.js 24. New Functions should use second-generation
triggers and normally inherit the global `me-west1` region and
`maxInstances: 10` limit.

Environment-specific Function configuration must use
`firebase-functions/params`:

- Use `defineSecret` for sensitive values, except for the SQL password described
  below.
- Set each secret separately in `solarsys-dev` and `solarsys-prod`.
- Use typed parameters such as `defineString` for non-secret values.
- Do not use legacy `functions.config()`;
  `disallowLegacyRuntimeConfig` is enabled.

## Local development

### Commands

Run the Angular application:

```powershell
npm start
```

Run the local backend against the mock implementation:

```powershell
npm run srv-mock
```

Run the same local emulator stack against the development SQL instance:

```powershell
npm run srv-sql
```

`npm run srv` remains available and delegates to `npm run srv-mock`.

Stop stale Firebase emulator processes:

```powershell
npm run kill
```

Both local commands share one orchestrator script and keep the same startup
workflow:

1. Clears stale Firebase emulator ports.
2. Builds Functions.
3. Starts Auth, Functions, and Storage emulators.
4. Imports persisted data from [`emulator-data/`](../emulator-data/).
5. Waits for each emulator to become ready.
6. Runs the idempotent seed.
7. Exports emulator state on shutdown.

Angular port `4200` is intentionally not killed; the developer stops the Angular
server manually.
On a shared machine, inspect the emulator ports and obtain approval before
the startup script terminates any existing processes.

For `srv-sql`, run `gcloud auth application-default login` once and refresh the
credentials when required. ADC is distinct from Firebase CLI login. Developers
need Cloud SQL Client on the dev project and secret accessor on the dev SQL
password secret. Mock-only development requires neither ADC nor SQL access.
The emulator's Firebase user must also sign in; Google ADC is not app auth.

### SQL connections and secret

The dev and local SQL modes use `solarsys-dev:me-west1:solarsydev`; prod uses
`solarsys-prod:me-west1:solarsysprod`. Each uses its own project's
`SOLARSYS_SQL_PASSWORD` Secret Manager secret and configured dedicated runtime
account. The database and login are configured separately in each alias file.
No passwords belong in those files.

The SQL secret is fetched directly using ADC only during lazy SQL initialization.
Unlike unrelated secrets, it is deliberately not bound with `defineSecret`:
the emulator otherwise attempts secret access even for mock invocations.
The value is kept in memory. After rotation, restart the local emulators and
restart or redeploy affected cloud runtimes to pick up the latest version.

Each callable process has a pool of at most two connections, with up to ten
instances per callable. Three independently scaling callables can therefore
use up to 60 database connections, in addition to developers and other clients;
review capacity and actual platform scaling before deployment.
The current SQL logins can write to the source table even though this code
only issues reads. Provision dedicated least-privilege read-only SQL logins
before broader use. Rotate the previously exposed development password and
update its secret before broader use.

### Emulator ports

| Service | Port |
| ------- | ---- |
| Emulator UI | `4000` |
| Emulator hub | `4400` |
| Emulator logging | `4500` |
| Functions | `5001` |
| Auth | `9099` |
| Storage | `9199` |
| Functions inspector | `9229` |

The reusable Firebase client layer also defines Firestore emulator port `8080`,
but `npm run srv` does not start Firestore because the application does not
currently use it.

### Emulator seeding

Local Auth users are defined as a typed array in
[`functions/src/seeding/emulator-users.ts`](../functions/src/seeding/emulator-users.ts).
Do not duplicate fixture passwords in documentation.

[`emulator-seed.ts`](../functions/src/seeding/emulator-seed.ts):

- Requires Auth and Storage emulator host variables.
- Rejects execution when Google application credentials are present.
- Requires `GCLOUD_PROJECT=solarsys-dev`.
- Creates missing users without duplicating existing users.

The seed is local-only. Never add remote development users, production users,
service-account credentials, or copied production data.

### Local toolchain

- Repository Firebase CLI: `15.40.0`.
- Java: JDK 27 is used for the emulator suite.
- Package manager: npm.
- Root and Functions packages have separate lockfiles.

Use the repository-pinned Firebase CLI through npm scripts for repeatable local
and CI behavior.

## Build and deployment commands

Defined in [`package.json`](../package.json):

| Command | Purpose |
| ------- | ------- |
| `npm start` | Serve Angular with the local configuration |
| `npm run srv` | Alias for `npm run srv-mock` |
| `npm run srv-mock` | Start and seed persisted emulators with `local-mock` |
| `npm run srv-sql` | Start and seed persisted emulators with `local-sql` |
| `npm run kill` | Clear stale Firebase emulator ports |
| `npm run build:dev` | Build Angular for `solarsys-dev` |
| `npm run build:prod` | Build Angular for `solarsys-prod` |
| `npm run ci:build:dev` | Build development Angular and Functions |
| `npm run ci:build:prod` | Build production Angular and Functions |
| `npm run deploy:dev` | Deploy all declared resources to `solarsys-dev` |
| `npm run deploy:prod` | Deploy all declared resources to `solarsys-prod` |

Deployment scripts use:

```text
--non-interactive --force
```

This is intentional. CI never waits for confirmation, and a Function removed
from source is automatically removed from Firebase on the next deployment.
Do not remove `--force` as a generic safety cleanup; automatic source-to-cloud
synchronization is the desired behavior.

`predeploy:dev` and `predeploy:prod` validate the alias, environment, instance,
database, login and dedicated runtime account against their approved tuples.
The workflow runs the corresponding check before Google authentication.

## GitHub deployment architecture

### Branches and promotion

| Branch | Purpose | Deployment |
| ------ | ------- | ---------- |
| `main` | Normal development | None |
| `deploy-dev` | Development promotion | `solarsys-dev` |
| `deploy-prod` | Production promotion | `solarsys-prod` |

The branches are intentionally unprotected. There are no required pull
requests, approvals, or pre-merge status checks.

Promote development:

```powershell
git switch main
git pull --ff-only
git switch deploy-dev
git merge main
git push origin deploy-dev
git switch main
```

Promote production:

```powershell
git switch main
git pull --ff-only
git switch deploy-prod
git merge main
git push origin deploy-prod
git switch main
```

Normally, production should receive the same commit already exercised in
development.

### GitHub environments

Two GitHub environments exist:

| Environment | Allowed branch | Target project |
| ----------- | -------------- | -------------- |
| `development` | `deploy-dev` | `solarsys-dev` |
| `production` | `deploy-prod` | `solarsys-prod` |

Each environment defines these non-secret variables:

- `FIREBASE_PROJECT_ID`
- `WORKLOAD_IDENTITY_PROVIDER`
- `DEPLOY_SERVICE_ACCOUNT`

There are no Google deployment secrets or service-account JSON keys in GitHub.
Production has no manual approval.

View the environments at:
<https://github.com/shidav-apps/solarsys/settings/environments>.

### Workflow

The single workflow is
[`firebase-deploy.yml`](../../.github/workflows/firebase-deploy.yml). It:

1. Runs on pushes to `deploy-dev` and `deploy-prod`.
2. Selects `development` or `production`.
3. Checks out the triggering commit.
4. Installs Node.js 24.
5. Runs `npm ci` in the workspace and Functions package.
6. Runs the environment-specific Angular and Functions build.
7. Authenticates to Google through GitHub OIDC.
8. Runs the matching deployment script.

Per-branch concurrency prevents two deployments to the same Firebase project
from running simultaneously. Development and production may deploy
independently.

View workflow runs at:
<https://github.com/shidav-apps/solarsys/actions/workflows/firebase-deploy.yml>.

## Google Cloud authentication and permissions

### Deployment identities

| Environment | Service account |
| ----------- | --------------- |
| Development | `github-deployer@solarsys-dev.iam.gserviceaccount.com` |
| Production | `github-deployer@solarsys-prod.iam.gserviceaccount.com` |

Each service account belongs only to its matching project and has no
user-managed keys.

### Workload Identity Federation

Each project contains:

- Workload Identity Pool: `github-actions`.
- OIDC provider: `solarsys`.
- Issuer: `https://token.actions.githubusercontent.com`.

Provider resources:

```text
projects/171199085972/locations/global/workloadIdentityPools/github-actions/providers/solarsys
projects/361915237419/locations/global/workloadIdentityPools/github-actions/providers/solarsys
```

Mapped token attributes:

```text
google.subject=assertion.sub
attribute.ref=assertion.ref
attribute.repository_id=assertion.repository_id
attribute.repository_owner_id=assertion.repository_owner_id
```

Both providers require:

- Repository ID: `1491313386`.
- Repository owner ID: `212333886`.

The development provider additionally requires
`refs/heads/deploy-dev`; production requires `refs/heads/deploy-prod`.

Each `github-deployer` grants `roles/iam.workloadIdentityUser` to the principal
set for repository ID `1491313386` in its own pool. Google therefore validates
the repository and exact branch independently of GitHub environment settings.

### Project roles

Each `github-deployer` has:

| Role | Purpose |
| ---- | ------- |
| `roles/firebase.admin` | Manage the Firebase deployment surface: Hosting, Functions, Authentication, Rules, Storage metadata, Extensions information, and related resources |
| `roles/serviceusage.serviceUsageAdmin` | Inspect and enable APIs required by Firebase deployments |

These intentionally broad standard roles replaced a brittle collection of
small product roles. The goal is a maintainable deployment identity that can
continue working as Firebase adds deployment prerequisites.

### Runtime service-account bindings

Each deployer has `roles/iam.serviceAccountUser` on its matching project's
dedicated Functions runtime account (and the existing default accounts).
The callables use the dedicated account; it has Cloud SQL Client on its project
and secret accessor on that project's SQL password secret.

Development:

```text
171199085972-compute@developer.gserviceaccount.com
solarsys-dev@appspot.gserviceaccount.com
```

Production:

```text
361915237419-compute@developer.gserviceaccount.com
solarsys-prod@appspot.gserviceaccount.com
```

These bindings allow Functions deployment to attach the correct runtime
identity. They do not grant the deployer permission to act as every service
account.

### APIs and Artifact Registry

Required Firebase and second-generation Functions APIs are enabled in both
projects, including:

- Firebase Management and Hosting.
- Identity Toolkit.
- Cloud Functions.
- Cloud Build.
- Artifact Registry.
- Cloud Run.
- Eventarc.
- Pub/Sub.
- Cloud Storage and Firebase Storage.
- Firebase Extensions.
- Cloud Resource Manager and Cloud APIs.

Second-generation Functions builds create images in the `gcf-artifacts`
Artifact Registry repository in `me-west1`. Deployments may create and maintain
an automatic cleanup policy because they use `--force`. Old build artifacts
are removed to control storage cost.

## Console locations

| Resource | Development | Production |
| -------- | ----------- | ---------- |
| Firebase overview | <https://console.firebase.google.com/project/solarsys-dev/overview> | <https://console.firebase.google.com/project/solarsys-prod/overview> |
| Authentication | <https://console.firebase.google.com/project/solarsys-dev/authentication/providers> | <https://console.firebase.google.com/project/solarsys-prod/authentication/providers> |
| Functions | <https://console.firebase.google.com/project/solarsys-dev/functions> | <https://console.firebase.google.com/project/solarsys-prod/functions> |
| Hosting | <https://console.firebase.google.com/project/solarsys-dev/hosting> | <https://console.firebase.google.com/project/solarsys-prod/hosting> |
| Storage | <https://console.firebase.google.com/project/solarsys-dev/storage> | <https://console.firebase.google.com/project/solarsys-prod/storage> |
| IAM | <https://console.cloud.google.com/iam-admin/iam?project=solarsys-dev> | <https://console.cloud.google.com/iam-admin/iam?project=solarsys-prod> |
| Service accounts | <https://console.cloud.google.com/iam-admin/serviceaccounts?project=solarsys-dev> | <https://console.cloud.google.com/iam-admin/serviceaccounts?project=solarsys-prod> |
| Workload Identity | <https://console.cloud.google.com/iam-admin/workload-identity-pools?project=solarsys-dev> | <https://console.cloud.google.com/iam-admin/workload-identity-pools?project=solarsys-prod> |
| Enabled APIs | <https://console.cloud.google.com/apis/dashboard?project=solarsys-dev> | <https://console.cloud.google.com/apis/dashboard?project=solarsys-prod> |
| Artifact Registry | <https://console.cloud.google.com/artifacts?project=solarsys-dev> | <https://console.cloud.google.com/artifacts?project=solarsys-prod> |

## Decisions and invariants for future agents

Preserve these decisions unless the developer explicitly changes them:

1. Keep one shared Firebase structure for both remote projects.
2. Keep explicit `dev` and `prod` aliases; do not add a default Firebase alias.
3. Keep Functions and Storage in `me-west1`.
4. Keep local, development, and production Angular configurations distinct.
5. Never allow a deployable environment to connect to emulators.
6. Keep `npm run srv` as the default local backend entrypoint, and keep
   `npm run srv-mock` and `npm run srv-sql` as explicit local implementation
   selectors.
7. Keep Angular port `4200` outside automatic port cleanup.
8. Define local Auth fixtures in the isolated `emulatorUsers` array.
9. Keep emulator seeding guarded, local-only, and idempotent.
10. Keep one deployment workflow unless dev and prod processes become
    materially different.
11. Keep GitHub deployments keyless through Workload Identity Federation.
12. Keep separate deployment identities and branch conditions per project.
13. Keep deployment branches unprotected while the developer wants direct,
    fast promotion.
14. Keep `--force`; removed Functions should disappear without approval.
15. Do not commit credentials, service-account keys, remote passwords, or
    copied production data.
16. Use `firebase-functions/params`, not legacy runtime config.
17. Treat [`todo.md`](../todo.md) as the completed implementation
    history; use this document as the ongoing architecture reference.

## Completed outcome

- Local Angular and Firebase emulator development works through `npm start`,
  `npm run srv` (default mock), `npm run srv-mock`, and `npm run srv-sql`.
- Development and production builds use separate Firebase client
  configurations.
- Email/password Authentication is enabled in both projects.
- Hosting, Functions, Storage rules, and Auth configuration deploy from one
  workflow.
- Pushes to `deploy-dev` and `deploy-prod` successfully deployed their matching
  Firebase projects.
- GitHub uses temporary OIDC credentials; no long-lived Google key is stored.
- The same application structure is maintained across development and
  production.
