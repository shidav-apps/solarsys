# Firebase environments and deployment TODO

## Target state

- The repository has one shared Firebase configuration that can be deployed to
  two Firebase projects with the same structure:
  - Development: `solarsys-dev`
  - Production: `solarsys-prod`
- A push or merge to `deploy-dev` deploys to development.
- A push or merge to `deploy-prod` deploys to production.
- Development work is merged into `main`, then promoted by merging `main` into
  the appropriate deployment branch.
- Email/password authentication is enabled and verified in both projects.

## 1. Prepare the Firebase projects

- [x] Confirm that `solarsys-dev` is the correct development Firebase project.
- [x] Create or identify the production Firebase project and record its project
      ID.
- [x] Confirm that both projects use the same billing plan and Firebase region
      requirements needed by Hosting, Functions, Storage, and Authentication.
- [x] Register a Web app in each Firebase project.
- [x] Record the non-secret Web SDK configuration for each app for later use by
      the Angular environment configuration.

### Step 1 results

- Both projects are active and use the Blaze billing plan.
- Hosting and Authentication do not require a matching regional resource.
- The existing development Storage bucket is in `me-west1` (Tel Aviv), and a
  bucket location cannot be changed after provisioning. Provision the
  production Storage bucket in `me-west1`.
- Use `me-west1` for 2nd gen Functions that interact with Storage to avoid
  unnecessary latency and network costs.
- Development Web app: `Solarsys Dev Web`

```json
{
  "projectId": "solarsys-dev",
  "appId": "1:171199085972:web:f3e4f68d235eea8b88e381",
  "storageBucket": "solarsys-dev.firebasestorage.app",
  "apiKey": "AIzaSyAPUOrVtJn6buuJZzMI63u0axuwxSO5Y0Y",
  "authDomain": "solarsys-dev.firebaseapp.com",
  "messagingSenderId": "171199085972"
}
```

- Production Web app: `Solarsys Prod Web`

```json
{
  "projectId": "solarsys-prod",
  "appId": "1:361915237419:web:1b5f5920ec8a77ea72966e",
  "storageBucket": "solarsys-prod.firebasestorage.app",
  "apiKey": "AIzaSyDmOEH_lrhJH5V9PZHkqPAntDvU3XECIkU",
  "authDomain": "solarsys-prod.firebaseapp.com",
  "messagingSenderId": "361915237419"
}
```

## 2. Configure project aliases

- [x] Replace the single `default` project mapping in `.firebaserc` with
      explicit `dev` and `prod` aliases.
- [x] Map `dev` to `solarsys-dev`.
- [x] Map `prod` to `solarsys-prod`.
- [x] Verify the aliases and clear the active project with
      `npx -y firebase-tools@latest use --clear`.
- [x] Avoid relying on a `default` alias in scripts and CI; always select the
      target project explicitly.

### Step 2 results

- `.firebaserc` now maps `dev` to `solarsys-dev` and `prod` to
  `solarsys-prod`.
- The previous `default` alias was removed to prevent accidental deployments
  to an implicit project.
- The local active-project selection was cleared. Firebase commands must use
  `--project dev` or `--project prod`.
- Both aliases were verified by listing the registered Web app through each
  alias.

## 3. Keep both projects structurally identical

- [x] Review `firebase.json` as the shared source of truth for Hosting,
      Functions, Storage, and Authentication configuration.
- [x] Review `storage.rules` and confirm that the same rules should be deployed
      to both environments.
- [x] Confirm that environment-specific values are not hard-coded in
      `firebase.json`, source code, or rules.
- [x] Define how Functions runtime configuration and secrets will be created
      separately in each project.
- [x] Deploy the shared Auth and Storage configuration to development with the
      explicit `dev` project alias.
- [x] Deploy the same Auth and Storage configuration to production with the
      explicit `prod` project alias.
- [x] Verify in both Firebase projects that Hosting, Functions, Storage, and
      Authentication have the expected structure.

### Step 3 results

- `firebase.json` remains the shared deployment configuration for both
  environments and contains no project-specific values.
- `storage.rules` denies all client reads and writes in both environments until
  application-specific access rules are designed.
- Both default Storage buckets are regional and located in `me-west1`:
  - `solarsys-dev.firebasestorage.app`
  - `solarsys-prod.firebasestorage.app`
- Email/password Authentication and the shared Storage rules were deployed
  successfully with:
  - `npx -y firebase-tools@latest deploy --only storage,auth --project dev --non-interactive`
  - `npx -y firebase-tools@latest deploy --only storage,auth --project prod --non-interactive`
- Both projects have their default Hosting site:
  - `https://solarsys-dev.web.app`
  - `https://solarsys-prod.web.app`
- Both Functions backends and required APIs are initialized. No functions are
  deployed because the source currently exports no functions.
- The global Functions region is explicitly set to `me-west1`; Functions in
  this region must use 2nd gen triggers.
- Hosting configuration has not been released yet because there is no Angular
  build output in `dist/main-app/browser`. It will be deployed after the
  Angular application and environment builds are configured.
- Future Functions configuration must use `firebase-functions/params`:
  - Use `defineSecret` for sensitive values and set each secret separately with
    `npx -y firebase-tools@latest functions:secrets:set <NAME> --project dev`
    and `--project prod`.
  - Use typed parameter definitions such as `defineString` for non-secret
    environment-specific values.
  - Do not use legacy `functions.config()`; `firebase.json` enforces
    `disallowLegacyRuntimeConfig`.

## 4. Add Angular environment configuration

- [x] Define a typed environment model with:
  - `name`: `local`, `dev`, or `prod`.
  - `isLocal`: whether the application is running through the local
    development configuration.
  - `useEmulators`: whether local Firebase SDK instances should connect to the
    Firebase Emulator Suite.
  - `firebase`: the Firebase Web SDK configuration for the selected project.
- [x] Add three Angular environment files:
  - Local: used by `ng serve`; uses the development Firebase project identity
    and can connect the SDKs to local emulators.
  - Development: used by the deployable development build; connects to
    `solarsys-dev`.
  - Production: used by the deployable production build; connects to
    `solarsys-prod`.
- [x] Put each Firebase Web app's SDK configuration in its corresponding
      environment file. Do not treat the public Web SDK configuration as a
      server-side secret.
- [x] Configure Angular build configurations and file replacements for
      `local`, `development`, and `production`.
- [x] Make `ng serve` use the `local` configuration by default.
- [x] Keep production as the default `ng build` configuration, while requiring
      an explicit named script for a development deployment build.
- [x] Initialize the Firebase client SDK from the selected Angular environment.
- [x] Connect Firebase SDK services to emulators only when
      `environment.useEmulators` is true; do not silently fall back to remote
      Firebase services.
- [x] Display the current non-sensitive environment name and local/emulator
      status in the root app component.
- [x] Add unambiguous scripts:
  - `start`: serve the local configuration.
  - `build:dev`: build for `solarsys-dev`.
  - `build:prod`: build for `solarsys-prod`.
- [x] Verify all three modes:
  - The local build reports `local` and uses the configured emulator setting.
  - The development build reports `dev` and contains only the
    `solarsys-dev` Firebase configuration.
  - The production build reports `prod` and contains only the
    `solarsys-prod` Firebase configuration.
- [x] Confirm that all build outputs remain compatible with
      `dist/main-app/browser` in `firebase.json`.

### Step 4 results

- Installed the modular Firebase Web SDK and AngularFire 22.
- Added a typed discriminated environment model that prevents deployable
  `dev` and `prod` configurations from enabling emulators.
- Added:
  - `environment.ts` for local development using the `solarsys-dev` identity
    with Auth and Storage emulators enabled.
  - `environment.development.ts` for remote `solarsys-dev`.
  - `environment.production.ts` for remote `solarsys-prod`.
- Added reusable Firebase infrastructure under `src/lib/firebase` with feature
  builders for Authentication, Storage, Firestore, and Functions.
- The application selects Authentication, Functions, and Storage through
  `provideFirebaseConfig`; unused Firebase products remain out of the bundle.
- Emulator defaults are owned by the reusable Firebase layer:
  - Authentication: `127.0.0.1:9099`
  - Storage: `127.0.0.1:9199`
  - Firestore: `127.0.0.1:8080`
  - Functions: `127.0.0.1:5001`
- Each feature builder accepts optional host and port overrides, while normal
  application configuration only passes `environment.useEmulators`.
- Functions use the `me-west1` region in local, development, and production
  configurations.
- Start the configured Auth, Functions, and Storage emulators with
  `npm run emulators`.
- `npm start` serves the `local` configuration.
- `npm run build:dev` builds the remote development configuration.
- `npm run build:prod` builds the production configuration.
- The root component displays the selected environment, local status, and
  emulator status.
- Local, development, and production builds all passed. Bundle inspection
  confirmed that development contains only the `solarsys-dev` identity and
  production contains only the `solarsys-prod` identity.
- A browser runtime check confirmed that the local app displays `local`,
  reports local mode, and reports emulators enabled.
- All build modes output to `dist/main-app/browser`, matching Firebase Hosting.

## 5. Enable email/password authentication

- [x] Keep `auth.providers.emailPassword` enabled in `firebase.json`.
- [x] Deploy the Auth configuration to development:
      `npx -y firebase-tools@latest deploy --only auth --project dev`.
- [x] Deploy the Auth configuration to production:
      `npx -y firebase-tools@latest deploy --only auth --project prod`.
- [x] Verify in each Firebase console that the Email/Password sign-in provider
      is enabled.
- [x] Add the Firebase Authentication SDK to the Angular application.
- [x] Implement and test sign-up, sign-in, sign-out, authentication-state
      restoration, and user-facing authentication errors.
- [x] Create separate test users in development and production; do not copy
      production users or credentials into development.

### Step 5 results

- Added a standalone email/password authentication panel with validated email
  and password fields.
- Implemented account creation, sign-in, sign-out, and restored authentication
  state through AngularFire.
- Added explicit user-facing messages for validation, invalid credentials,
  disabled users, unavailable providers, rate limiting, weak passwords, and
  network failures. Unexpected failures are logged and surfaced without silent
  fallback behavior.
- Verified against the local Auth emulator:
  - Created an emulator-only user.
  - Confirmed the signed-in state survived an application reload.
  - Confirmed sign-out and subsequent sign-in.
  - Confirmed an incorrect password produces the expected visible error.
- Use `npm run emulators:auth` for Auth-only local development.
- `npm run emulators` targets the development project and starts Auth,
  Functions, and Storage, but this machine must be upgraded to JDK 25 or later
  before the full suite can start with Firebase CLI 16.
- Separate remote test-user records were created through Firebase Console in
  the development and production projects. Passwords were entered directly by
  the user and were not exposed to or stored in the repository or chat.

## 6. Add local Firebase tooling and emulator workflow

- [x] Install and pin `firebase-tools` as a root development dependency so npm
      scripts and GitHub Actions use the repository version rather than a
      globally installed or dynamically downloaded CLI.
- [x] Install the local orchestration dependencies:
  - `concurrently` to keep the Emulator Suite running while the seed task
    executes.
  - `wait-on` to delay seeding until each required emulator is listening.
  - A TypeScript runner such as `tsx` in `functions` for the seed utility.
- [x] Add one `srv` command that clears stale emulator ports, builds Functions,
      starts Auth, Functions, and Storage with persisted data, and runs the
      minimal idempotent seed after the emulators are ready.
- [x] Create a root `emulator-data` baseline that can be imported on the first
      normal `npm run srv` execution and updated when the emulators exit.
- [x] Add an idempotent emulator seed utility under `functions/src/seeding`.
- [x] Make the seed utility refuse to run unless the expected Firebase emulator
      host environment variables are present.
- [x] Seed only the minimum local records needed to use the application. Do not
      include remote development or production passwords, service accounts, or
      copied production data.
- [x] Verify the installed Java runtime against the Firebase CLI requirement.
- [x] If required, install JDK 25 or later and configure `JAVA_HOME` and `PATH`.
- [x] Run `npm run srv` and verify:
  - Functions compile before startup.
  - Auth, Functions, and Storage become ready.
  - Persisted emulator data is imported.
  - Minimal seed data is added without duplicating existing records.
  - Emulator data is exported on shutdown.
- [x] Run `npm start` alongside `npm run srv` and verify the local Angular
      application can create/sign in users and call Functions through the
      emulators. Verify the Storage SDK reaches the Storage emulator and the
      current deny-all rules are enforced.
- [x] Add CI-oriented root scripts that use the pinned Firebase CLI:
  - `ci:build:dev` and `ci:build:prod`.
  - `deploy:dev` and `deploy:prod`, each with an explicit project alias and
    non-interactive deployment.

Step 6 verification notes:

- Firebase CLI is pinned to `15.40.0`, the newest compatible major release for
  AngularFire 22's declared Firebase CLI peer range. CLI 16 is not forced.
- Java `27.0.1.1` is active, and the machine-level `JAVA_HOME` points to
  `C:\Program Files\Java\jdk-27.0.1.1`.
- The intentionally non-secret local user is `local-user@solarsys.test` with
  password `local-password`.
- `emulatorHealth` returned `{ "status": "ok" }` through the Functions
  emulator, and the Storage emulator loaded and enforced `storage.rules`.
- `ci:build:dev` and `ci:build:prod` both compile the Angular application and
  Functions package successfully.
- Emulator import, explicit export, and idempotent reseeding were verified.
- Remaining npm audit findings are transitive Firebase CLI/Admin dependencies.
  Their suggested remediations require incompatible or breaking major
  upgrades, so no forced audit upgrade was applied.

## 7. Prepare secure GitHub deployment access

- [x] Create separate deployment identities for development and production.
- [x] Prefer GitHub Actions OpenID Connect/Workload Identity Federation over
      storing long-lived service-account keys.
- [x] Grant each deployment identity only the Firebase and Google Cloud roles
      required by the resources deployed from `firebase.json`.
- [x] Create GitHub environments named `development` and `production`.
- [x] Store each project ID and any environment-specific deployment values in
      the matching GitHub environment.
- [x] Restrict the production environment to the `deploy-prod` branch. Manual
      approval is intentionally disabled so production deploys automatically.
- [x] Confirm that no credentials, private keys, or sensitive runtime values
      are committed to the repository.

Step 7 verification notes:

- Development deployer:
  `github-deployer@solarsys-dev.iam.gserviceaccount.com`.
- Production deployer:
  `github-deployer@solarsys-prod.iam.gserviceaccount.com`.
- Each project has its own `github-actions` Workload Identity Pool and
  `solarsys` OIDC provider.
- Providers accept only GitHub repository ID `1491313386`, organization ID
  `212333886`, and the matching `deploy-dev` or `deploy-prod` branch.
- Each deployer has the standard `roles/firebase.admin` role for the Firebase
  deployment surface and `roles/serviceusage.serviceUsageAdmin` so the Firebase
  CLI can manage required APIs. This deliberately replaces the brittle set of
  separate product roles and bucket bindings.
- Each deployer can act only as its own project's Compute and App Engine
  default runtime service accounts. Firebase Functions deployment requires the
  App Engine account even though the deployed v2 Functions run with the Compute
  account.
- Both projects have a Firebase default Storage bucket in `ME-WEST1`:
  `solarsys-dev.firebasestorage.app` and
  `solarsys-prod.firebasestorage.app`.
- Required Functions deployment APIs are pre-enabled in both projects,
  including Cloud Functions, Cloud Build, Artifact Registry, Cloud Run,
  Eventarc, Pub/Sub, Cloud Storage, and Firebase Extensions.
- Foundational Firebase, Firebase Hosting, Identity Toolkit, Cloud APIs, and
  Cloud Resource Manager APIs are also pre-enabled. Service Usage Admin allows
  the deployment identities to handle future required Firebase API activation.
- Both deployment service accounts have no user-managed keys.
- Both GitHub environments define `FIREBASE_PROJECT_ID`,
  `WORKLOAD_IDENTITY_PROVIDER`, and `DEPLOY_SERVICE_ACCOUNT` as non-secret
  environment variables and contain no environment secrets.
- `development` allows only `deploy-dev`; `production` allows only
  `deploy-prod`.

## 8. Add the GitHub Actions deployment workflow

- [x] Create `.github/workflows/firebase-deploy.yml`.
- [x] Trigger the workflow on pushes to `deploy-dev` and `deploy-prod`.
- [x] Map `deploy-dev` to the `development` GitHub environment, development
      build, and development Firebase project.
- [x] Map `deploy-prod` to the `production` GitHub environment, production
      build, and production Firebase project.
- [x] Install root and Functions dependencies with `npm ci`.
- [x] Use the environment-specific Angular and Functions builds as the current
      pre-deployment checks. No automated test target or test files exist yet.
- [x] Build Angular with the configuration matching the target environment.
- [x] Build the Functions package.
- [x] Authenticate to Google Cloud using the target environment's deployment
      identity.
- [x] Deploy through the root `deploy:dev` or `deploy:prod` script so GitHub
      Actions uses the pinned Firebase CLI and an explicit project alias.
- [x] Add per-environment concurrency so two deployments to the same Firebase
      project cannot run at the same time.
- [x] Ensure a failed check, build, authentication, or deployment step fails the
      workflow visibly.

### How `firebase-deploy.yml` works

The workflow is stored at the repository root in
`.github/workflows/firebase-deploy.yml`. GitHub automatically recognizes YAML
files in this directory as GitHub Actions workflows. The Angular/Firebase
workspace is inside `solarsys-ws`, so workflow shell commands use that directory
as their working directory.

#### 1. Workflow and run names

```yaml
name: Deploy Firebase

run-name: Deploy ${{ github.ref_name == 'deploy-prod' && 'production' || 'development' }}
```

- `name` is the workflow name displayed in the GitHub **Actions** tab.
- `run-name` is the name displayed for an individual execution.
- `github.ref_name` contains the branch that started the workflow.
- The expression checks whether the branch is `deploy-prod`.
  - For `deploy-prod`, the run is named `Deploy production`.
  - Otherwise, the run is named `Deploy development`.
- The workflow can only be triggered by `deploy-dev` and `deploy-prod`, so the
  `otherwise` case can only mean `deploy-dev`.

#### 2. Branch triggers

```yaml
on:
  push:
    branches:
      - deploy-dev
      - deploy-prod
```

- `on` defines when GitHub starts the workflow.
- `push` means the workflow starts after a commit is pushed to a matching
  branch. Merging a pull request into one of these branches also counts as a
  push.
- Changes pushed to `main` do not deploy anything.
- A push to `deploy-dev` starts a development deployment.
- A push to `deploy-prod` starts a production deployment.

#### 3. Workflow permissions

```yaml
permissions:
  contents: read
  id-token: write
```

- `contents: read` allows the workflow to read and check out the repository.
  It does not allow the workflow to modify the repository.
- `id-token: write` allows GitHub to create a short-lived OIDC identity token
  for this workflow run.
- The OIDC token is presented to Google Cloud during authentication. Google
  checks the repository, owner, and branch before allowing the workflow to act
  as the matching deployment service account.
- This is why no service-account JSON key or Google password is stored in
  GitHub.

#### 4. Deployment concurrency

```yaml
concurrency:
  group: firebase-${{ github.ref_name }}
  cancel-in-progress: false
```

- A concurrency group prevents two runs in the same group from deploying at
  the same time.
- A development run uses the group `firebase-deploy-dev`.
- A production run uses the group `firebase-deploy-prod`.
- Development and production can run independently because they use different
  groups and different Firebase projects.
- `cancel-in-progress: false` means a newer deployment waits for an active
  deployment instead of cancelling it halfway through.

#### 5. The deployment job

```yaml
jobs:
  deploy:
    name: Deploy to ${{ github.ref_name == 'deploy-prod' && 'production' || 'development' }}
    runs-on: ubuntu-latest
    environment: ${{ github.ref_name == 'deploy-prod' && 'production' || 'development' }}
    defaults:
      run:
        working-directory: solarsys-ws
```

- `jobs` contains the work the workflow performs.
- This workflow has one job with the internal ID `deploy`.
- `name` gives that job a readable name in GitHub.
- `runs-on: ubuntu-latest` asks GitHub to create a temporary Linux machine for
  the job. GitHub deletes that machine after the job finishes.
- `environment` selects the GitHub environment:
  - `deploy-dev` selects `development`.
  - `deploy-prod` selects `production`.
- `defaults.run.working-directory` makes every `run` command execute inside the
  `solarsys-ws` application workspace instead of the repository root.
- Selecting the environment loads that environment's
  `FIREBASE_PROJECT_ID`, `WORKLOAD_IDENTITY_PROVIDER`, and
  `DEPLOY_SERVICE_ACCOUNT` variables.
- GitHub also applies the environment's branch restriction before the job can
  use it.

#### 6. Check out the repository

```yaml
- name: Check out repository
  uses: actions/checkout@v7
```

- A new GitHub runner starts without the SolarSys source code.
- `actions/checkout` downloads the exact commit that triggered the workflow.
- Later `npm` and Firebase commands therefore operate on the commit being
  deployed.
- This step must run before Google authentication because the authentication
  action writes its temporary credential file into the checked-out workspace.

#### 7. Set up Node.js and npm caching

```yaml
- name: Set up Node.js
  uses: actions/setup-node@v7
  with:
    node-version: 24
    cache: npm
    cache-dependency-path: |
      solarsys-ws/package-lock.json
      solarsys-ws/functions/package-lock.json
```

- `actions/setup-node` installs Node.js 24 on the temporary runner.
- Node.js 24 matches the runtime declared by the Functions package.
- `cache: npm` caches npm's downloaded package archive to make later workflow
  runs faster. It does not reuse an old `node_modules` directory.
- Both lockfiles are addressed from the repository root and included because
  the Angular application and Functions package have separate dependency
  trees.
- If either lockfile changes, GitHub creates a new cache key instead of using an
  outdated dependency cache.

#### 8. Install exact dependencies

```yaml
- name: Install dependencies
  run: |
    npm ci
    npm --prefix functions ci
```

- The first `npm ci` installs the root Angular and Firebase CLI dependencies.
- `npm --prefix functions ci` runs `npm ci` inside the `functions` directory
  and installs the Functions dependencies.
- `npm ci` uses the exact versions recorded in each `package-lock.json`.
- It fails if a lockfile does not agree with its `package.json`, which prevents
  an uncertain dependency set from being deployed.
- If either command fails, GitHub stops the job and does not authenticate or
  deploy.

#### 9. Build the correct environment

```yaml
- name: Build development
  if: github.ref_name == 'deploy-dev'
  run: npm run ci:build:dev

- name: Build production
  if: github.ref_name == 'deploy-prod'
  run: npm run ci:build:prod
```

- `if` makes each step branch-specific.
- A `deploy-dev` run executes only `ci:build:dev`.
- A `deploy-prod` run executes only `ci:build:prod`.
- Each script builds Angular with the matching Firebase client configuration
  and then compiles the Functions TypeScript package.
- There is currently no automated test target or test suite. These complete
  builds are therefore the current pre-deployment checks.
- Authentication happens only after a successful build, so invalid code never
  receives deployment credentials.

The scripts are defined in the root `package.json`:

```json
{
  "ci:build:dev": "npm run build:dev && npm --prefix functions run build",
  "ci:build:prod": "npm run build:prod && npm --prefix functions run build"
}
```

#### 10. Authenticate to Google Cloud

```yaml
- name: Authenticate to Google Cloud
  uses: google-github-actions/auth@v3
  with:
    project_id: ${{ vars.FIREBASE_PROJECT_ID }}
    workload_identity_provider: ${{ vars.WORKLOAD_IDENTITY_PROVIDER }}
    service_account: ${{ vars.DEPLOY_SERVICE_ACCOUNT }}
```

- `google-github-actions/auth` requests the OIDC token allowed by
  `id-token: write`.
- The three `vars` values come from the selected GitHub environment, not from
  this file.
- `project_id` identifies the target Google Cloud/Firebase project.
- `workload_identity_provider` identifies the Google configuration that trusts
  this GitHub repository and the matching deployment branch.
- `service_account` identifies the development or production machine identity
  the workflow wants to use.
- Google independently validates the token before issuing short-lived
  credentials.
- The generated credentials exist only for this job and are removed after the
  job. No permanent service-account key is used.
- If the repository, owner, branch, provider, or service account does not
  match Google's configuration, this step fails and deployment never runs.

#### 11. Deploy the correct Firebase project

```yaml
- name: Deploy development
  if: github.ref_name == 'deploy-dev'
  run: npm run deploy:dev

- name: Deploy production
  if: github.ref_name == 'deploy-prod'
  run: npm run deploy:prod
```

- A `deploy-dev` run executes only `deploy:dev`.
- A `deploy-prod` run executes only `deploy:prod`.
- The scripts use the repository's pinned Firebase CLI and explicit Firebase
  aliases:

```json
{
  "deploy:dev": "firebase deploy --project dev --non-interactive --force",
  "deploy:prod": "firebase deploy --project prod --non-interactive --force"
}
```

- The aliases are defined in `.firebaserc`:

```json
{
  "projects": {
    "dev": "solarsys-dev",
    "prod": "solarsys-prod"
  }
}
```

- `--non-interactive` prevents the automated workflow from waiting for answers
  that nobody can provide.
- `--force` lets CI create the Functions artifact cleanup policy and apply
  deletions without waiting for confirmation. A Function removed from source
  can therefore also be removed from Firebase by the next deployment.
- `firebase deploy` reads `firebase.json` and deploys the declared Hosting,
  Functions, Storage rules, and email/password Authentication configuration.
- The development service account has permissions only in the development
  project, and the production service account has permissions only in the
  production project.

#### 12. Failure behavior

GitHub runs steps from top to bottom. A normal command that returns an error
stops the job immediately. Therefore:

1. A dependency installation failure prevents the build.
2. A build failure prevents authentication.
3. An authentication failure prevents deployment.
4. A Firebase deployment failure marks the entire workflow run as failed.

There are no broad error handlers or `continue-on-error` settings, so GitHub
cannot display a successful deployment when one of the required steps failed.

#### Complete branch mapping

| Pushed branch | GitHub environment | Build script        | Deploy script     | Firebase project |
| ------------- | ------------------ | ------------------- | ----------------- | ---------------- |
| `deploy-dev`  | `development`      | `ci:build:dev`      | `deploy:dev`      | `solarsys-dev`   |
| `deploy-prod` | `production`       | `ci:build:prod`     | `deploy:prod`     | `solarsys-prod`  |

## 9. Configure the promotion branches

- [x] Create `deploy-dev` from `main`.
- [x] Create `deploy-prod` from `main`.
- [x] Keep `main`, `deploy-dev`, and `deploy-prod` unprotected for now.
- [x] Do not require pull requests, approvals, or pre-merge status checks.
- [x] Document the direct promotion flow.

Branch protection is intentionally not being added. The repository currently
has one developer, and neither environment is serving a live production
system. Deployment should remain quick and direct during this stage.

### Deploy the latest `main` commit to development

```bash
git switch main
git pull --ff-only
git switch deploy-dev
git merge main
git push origin deploy-dev
git switch main
```

Pushing `deploy-dev` starts `firebase-deploy.yml`, selects the `development`
GitHub environment, and deploys to `solarsys-dev`.

### Deploy the latest `main` commit to production

```bash
git switch main
git pull --ff-only
git switch deploy-prod
git merge main
git push origin deploy-prod
git switch main
```

Pushing `deploy-prod` starts the same workflow, selects the `production`
GitHub environment, and deploys to `solarsys-prod`. No pull request or approval
is required.

For now, fixes should be made on `main` and then merged into whichever
deployment branch needs the fix. This keeps `main` as the source of the
development history without adding a separate hotfix process.

Step 9 progress:

- `deploy-dev` exists on GitHub and accepts direct pushes.
- The first complete development deployment succeeded through GitHub Actions.
- `deploy-prod` exists on GitHub and accepts direct pushes.
- The first complete production deployment succeeded from the same commit that
  was verified in development.

## 10. Deployment setup reference

The pipeline is complete. No additional verification work is planned.

### GitHub setup

#### Deployment branches

| Branch        | Purpose                  | Result of a push              |
| ------------- | ------------------------ | ----------------------------- |
| `main`        | Normal development       | No deployment                 |
| `deploy-dev`  | Development promotion    | Deploys to `solarsys-dev`     |
| `deploy-prod` | Production promotion     | Deploys to `solarsys-prod`    |

The branches are intentionally not protected. Direct merges and pushes are
allowed, and no pull request or approval is required.

Where to see them:

- GitHub repository **Code** page, using the branch selector:
  <https://github.com/shidav-apps/solarsys/branches>

#### GitHub environments

Two GitHub environments select the target-specific deployment identity:

| Environment   | Allowed branch | Firebase project | Deployment service account |
| ------------- | -------------- | ---------------- | -------------------------- |
| `development` | `deploy-dev`   | `solarsys-dev`   | `github-deployer@solarsys-dev.iam.gserviceaccount.com` |
| `production`  | `deploy-prod`  | `solarsys-prod`  | `github-deployer@solarsys-prod.iam.gserviceaccount.com` |

Each environment contains these non-secret variables:

- `FIREBASE_PROJECT_ID`
- `WORKLOAD_IDENTITY_PROVIDER`
- `DEPLOY_SERVICE_ACCOUNT`

The environments contain no Google passwords, service-account JSON files, or
other deployment secrets. Production has no required reviewer or manual
approval.

Where to see them:

- GitHub repository **Settings** > **Environments**:
  <https://github.com/shidav-apps/solarsys/settings/environments>
- Select `development` or `production` to see its allowed branch and variables.

#### GitHub Actions workflow

The workflow is stored at the repository root in
`.github/workflows/firebase-deploy.yml`. It:

1. Runs only for pushes to `deploy-dev` or `deploy-prod`.
2. Selects the matching GitHub environment.
3. Checks out the pushed commit.
4. Installs Node.js 24.
5. Installs root and Functions dependencies with `npm ci`.
6. Builds the matching Angular configuration and compiles Functions.
7. Requests a short-lived GitHub OIDC token.
8. Exchanges that token through Google Workload Identity Federation.
9. Temporarily acts as the matching deployment service account.
10. Runs `deploy:dev` or `deploy:prod`.

The deployment scripts use `--non-interactive --force`. Therefore, the workflow
does not wait for answers, and a Function removed from source is also removed
from Firebase automatically during deployment.

Where to see it:

- Workflow source:
  <https://github.com/shidav-apps/solarsys/blob/main/.github/workflows/firebase-deploy.yml>
- Workflow runs and logs:
  <https://github.com/shidav-apps/solarsys/actions/workflows/firebase-deploy.yml>
- Deployment commands: `solarsys-ws/package.json`.
- Firebase aliases: `solarsys-ws/.firebaserc`.
- Deployed Firebase resources: `solarsys-ws/firebase.json`.

### Google Cloud and Firebase setup

The development and production setups use the same structure but are completely
separate:

| Purpose     | Development | Production |
| ----------- | ----------- | ---------- |
| Project ID  | `solarsys-dev` | `solarsys-prod` |
| Project number | `171199085972` | `361915237419` |
| Deployer | `github-deployer@solarsys-dev.iam.gserviceaccount.com` | `github-deployer@solarsys-prod.iam.gserviceaccount.com` |
| Default Storage bucket | `solarsys-dev.firebasestorage.app` | `solarsys-prod.firebasestorage.app` |
| Storage and Functions region | `ME-WEST1` / `me-west1` | `ME-WEST1` / `me-west1` |

#### Workload Identity Federation

Each project contains:

- A Workload Identity Pool named `github-actions`.
- A provider named `solarsys`.
- GitHub's token issuer:
  `https://token.actions.githubusercontent.com`.
- Attribute mappings for the GitHub subject, branch, repository ID, and owner
  ID.

The provider checks immutable GitHub IDs and the exact deployment branch:

| Project | Repository ID | Owner ID | Required branch |
| ------- | ------------- | -------- | --------------- |
| `solarsys-dev` | `1491313386` | `212333886` | `refs/heads/deploy-dev` |
| `solarsys-prod` | `1491313386` | `212333886` | `refs/heads/deploy-prod` |

This means changing a GitHub environment variable is not enough to bypass the
branch restriction. Google independently validates the claims in GitHub's OIDC
token.

Where to see it:

- Development **Workload Identity Federation**:
  <https://console.cloud.google.com/iam-admin/workload-identity-pools?project=solarsys-dev>
- Production **Workload Identity Federation**:
  <https://console.cloud.google.com/iam-admin/workload-identity-pools?project=solarsys-prod>
- Open the `github-actions` pool and then the `solarsys` provider to see the
  issuer, mappings, and condition.

#### Deployment service accounts and GitHub trust

Each project has its own `github-deployer` service account. The service account
grants `roles/iam.workloadIdentityUser` to the principal set for repository ID
`1491313386` in that project's `github-actions` pool.

This binding allows a valid GitHub workflow token to impersonate the deployer.
Neither deployment service account has a user-managed key.

Where to see it:

- Development **Service Accounts**:
  <https://console.cloud.google.com/iam-admin/serviceaccounts?project=solarsys-dev>
- Production **Service Accounts**:
  <https://console.cloud.google.com/iam-admin/serviceaccounts?project=solarsys-prod>
- Open `github-deployer`, then inspect **Permissions** for Workload Identity
  User and **Keys** to confirm there are no user-managed keys.

#### Project-level deployment permissions

Each `github-deployer` has two project-level roles:

| Role | Reason |
| ---- | ------ |
| `roles/firebase.admin` | Deploys and manages the Firebase resources declared by the repository, including Hosting, Functions, Authentication, Storage metadata, Security Rules, and Firebase Extensions information. |
| `roles/serviceusage.serviceUsageAdmin` | Lets the Firebase CLI inspect and enable Google APIs required by Firebase deployments. |

This deliberately uses two broad, standard roles instead of many small
product-specific roles. It is easier to understand and maintain as Firebase
adds deployment prerequisites.

Where to see them:

- Development **IAM**:
  <https://console.cloud.google.com/iam-admin/iam?project=solarsys-dev>
- Production **IAM**:
  <https://console.cloud.google.com/iam-admin/iam?project=solarsys-prod>
- Filter the principals by `github-deployer`.

#### Functions runtime impersonation

Firebase Functions deployment needs permission to attach the project's runtime
service accounts to deployed services. Each deployer therefore has
`roles/iam.serviceAccountUser` on only its own project's two default runtime
accounts:

Development:

- `171199085972-compute@developer.gserviceaccount.com`
- `solarsys-dev@appspot.gserviceaccount.com`

Production:

- `361915237419-compute@developer.gserviceaccount.com`
- `solarsys-prod@appspot.gserviceaccount.com`

This is a service-account-level binding, not permission to impersonate every
service account in the project.

Where to see it:

- Open **Service Accounts** in the matching project.
- Open each runtime account.
- Inspect **Permissions** and find the matching `github-deployer` with
  **Service Account User**.

#### Firebase products and deployed resources

The pipeline deploys:

- Angular output to Firebase Hosting.
- The `emulatorHealth` second-generation Function in `me-west1`.
- `storage.rules` to the default Storage bucket.
- Email/password Authentication configuration.

Where to see the deployed resources:

| Product | Development | Production |
| ------- | ----------- | ---------- |
| Firebase overview | <https://console.firebase.google.com/project/solarsys-dev/overview> | <https://console.firebase.google.com/project/solarsys-prod/overview> |
| Authentication | <https://console.firebase.google.com/project/solarsys-dev/authentication/providers> | <https://console.firebase.google.com/project/solarsys-prod/authentication/providers> |
| Functions | <https://console.firebase.google.com/project/solarsys-dev/functions> | <https://console.firebase.google.com/project/solarsys-prod/functions> |
| Hosting | <https://console.firebase.google.com/project/solarsys-dev/hosting> | <https://console.firebase.google.com/project/solarsys-prod/hosting> |
| Storage | <https://console.firebase.google.com/project/solarsys-dev/storage> | <https://console.firebase.google.com/project/solarsys-prod/storage> |
| Enabled APIs | <https://console.cloud.google.com/apis/dashboard?project=solarsys-dev> | <https://console.cloud.google.com/apis/dashboard?project=solarsys-prod> |

#### Artifact cleanup

Second-generation Functions builds create container images in Artifact
Registry. Deployments use `--force`, allowing Firebase to create and maintain a
cleanup policy automatically. Old build images are removed to prevent storage
costs from growing indefinitely.

Where to see it:

- Development **Artifact Registry**:
  <https://console.cloud.google.com/artifacts?project=solarsys-dev>
- Production **Artifact Registry**:
  <https://console.cloud.google.com/artifacts?project=solarsys-prod>
- Open the `gcf-artifacts` repository in `me-west1` and inspect its cleanup
  policies.