# Solarsys

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.1.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Authentication

The local configuration connects to the Firebase Auth emulator and delays sign-in
by two seconds to make its pending state visible. The login form uses
email and password; Firebase persists the session across page reloads and development
server rebuilds. Routes are matched according to the restored authentication state.
After a successful form sign-in, a brief confirmation appears before navigation.
Signing in or an unexpected sign-out keeps the requested URL, including its query and
fragment. Explicit sign-out returns to `/`.

The authenticated shell loads shared references before displaying the Service Calls
dashboard, while retaining sign-out and retry during initialization. Dashboard
filters and sorting last for the current authenticated SPA session. Quick access,
export, and the create and detail workflows are deferred; their controls are not
shown. New protected routes belong under the authenticated route in
`projects/main-app/src/app/app.routes.ts`.

Redux DevTools shows dashboard and table row counts rather than full row arrays;
the table also summarizes template references to avoid costly serialization.
This only affects the debugging view, not the application data.

## Application API

The application data contract and `API_SERVICE` injection token are in
`projects/main-app/src/app/api/api.service.ts`. Shared type-only API and domain
models and the synthetic mock implementation live under `functions/src`.
Both client and server import shared model namespaces through the type-only
alias:

```ts
import type { Api, Model } from '@common-model';
```

Three Firebase callables provide application metadata, global dashboard counts,
and filtered, sorted dashboard pages, including 100 sites across 10 customers
and 50 technicians.
Dashboard pagination applies after filtering and sorting; cursors
are opaque and tied to the query. The mock's literal text matching, SLA/at-risk and
Billable values are illustrative, not rules for the future backend. The
same backend mock runs in the local emulator and deployed Functions. Mock calls
simulate a random delay of 50–700 ms, most likely near 200 ms. The client
aborts per-request calls; backend cancellation is cooperative and store guards
still protect against stale responses. Date filters use local calendar dates
converted to UTC boundaries by the client.

Mocking application data does not mock authentication. Local sign-in still
requires the Firebase Auth emulator, but the mock callables do not check the session
and are accessible without authentication. See
`.github/instructions/api.instructions.md` for extending the contract.

## Table sorting

`lib-table` accepts a two-way `sort` model (`{ column, direction }`) and a `sortMode`
input. The default `internal` mode sorts the supplied rows locally when `sortable`
is enabled. In `external` mode, header clicks update the sort model without
reordering the supplied rows; the parent must request and provide sorted data.
Set `pending` while loading data for any reason to show a loading state instead of
the rows. The parent owns requests, errors, and handling stale responses. Sort
headers are native buttons; the focused virtual viewport supports arrow, Page,
Home and End keys. Row activation remains the consumer's responsibility.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
