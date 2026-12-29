# Step 02: Move the mock API to Firebase Functions

## Status and scope

This approved plan moves
the existing application API operations and their synthetic data and logic to
Firebase callable Functions, consolidates application metadata into one
operation, and adds the agreed creation-date filter.
The client continues to use the same application API through `API_SERVICE`.
No database, real customer data, or production business rules are included.

The local Functions emulator and the deployed Firebase Functions run the **same
backend code**, including the same mock implementation produced by
`api(auth, signal)`.
There is no emulator-only mock or separate real-data implementation in this
step. A future step may provide an alternative API object backed by a real
database; do not design or implement that alternative now.

The [review decisions](#review-decisions) record the agreed behavior. The
file paths and helper names below specify the implementation blueprint.

## Pre-migration behavior and constraints

- [`api.service.ts`](../../projects/main-app/src/app/api/api.service.ts) defines
  `ApiService` as an interface and exports the `API_SERVICE` injection token.
  `provideApi()` currently supplies `MockApiService` in every environment.
- Four methods exist: `getSites`, `getReferenceConfiguration`,
  `getDashboardCounts`, and `queryDashboard`. Each accepts an optional
  `AbortSignal`; the dashboard query also receives a `DashboardRequest`.
- The mock has 100 synthetic sites, 50 technicians, and 1,286 calls. Its
  generated timestamps are relative to module initialization. The query
  filters and sorts the complete dataset before pagination, and its continuation
  embeds the query, offset, and a time used for consistent SLA filtering.
- Mock reads currently wait for a cancellable random 50–700 ms delay, peaking at
  200 ms. The mock does not check authentication.
- Counts currently use the JavaScript runtime's local day. Moving that calculation
  from the browser to the Functions runtime can change “scheduled today.”
- Angular resources pass abort signals into the API. Dashboard requests also use
  identity and generation guards; reference data uses identity and epoch guards.
  Preserve these protections when changing transports.
- [`index.ts`](../../functions/src/index.ts) already exports the callable
  `emulatorHealth` and sets Functions v2 defaults to `me-west1` and
  `maxInstances: 10`. The client already provides regional Firebase Functions
  and connects the local Functions emulator; do not initialize a second instance.
- All three app configurations currently select the mock API. The intended
  transport replacement applies to all of them: local uses the emulator; dev
  and prod use their respective deployed Functions. The data remains synthetic.

## Architecture and call flow

```text
DashboardStore / MetadataStore
  -> API_SERVICE -> ApiService
    -> typed httpsCallable
      -> index.ts onCall handler
        -> handle(request, signal, operation)
          -> api(request.auth, signal) -> BackendApi method
            -> backend mock data and query helpers
```

`ApiService` creates typed Firebase callable references per request and
converts each callable result to a Promise of the declared response data. It owns
the application-facing contract, including adapting cancellation and request data.
The backend `api(auth, signal)` builder returns an object whose methods
implement the logical API; handlers forward validated data and auth rather than
implementing domain logic. The returned object's methods contain the mock
operation logic currently in `MockApiService`, using backend data and query
helpers as needed. Auth is passed without being used; the signal is used for
cooperative cancellation.

There are **three API callable exports**: application metadata, dashboard
counts, and dashboard queries. Metadata replaces the separate sites and
configuration operations. Remove `emulatorHealth`: it only tested deployment.

## Complete code inventory

### Shared backend-owned models

Put both groups of shared types under `functions/src/models/`:

- **`Api`** contains method-specific request and response structures.
- **`Model`** contains the domain entities and their supporting domain types.

Expose both groups as named type namespaces through the backend-owned
`@common-model` entry point. The client and backend use the same short import
and refer to types as `Api.GetApplicationMetadataResponse` or `Model.Site`:

```ts
import type { Api, Model } from '@common-model';
```

`Api` and `Model` are named type-only namespace exports, not server runtime
code. Each is imported without an `as` alias; a single module cannot provide
two distinct default exports. Type-only imports are erased from emitted
JavaScript, so Node does not need runtime path-alias resolution. The browser
imports only types. Avoid duplicate models or a client-owned copy. Keep shared
types readonly, serializable, and free of Angular and Firebase SDK objects.

#### How the `@common-model` path works

`@common-model` is a TypeScript **path alias**: a short module name that
TypeScript resolves using the `paths` setting in `compilerOptions`. Neither
configuration sets `baseUrl`, so each target path is relative to the
configuration file that declares it, not to the file containing the import.

The client inherits the workspace
[`tsconfig.json`](../../tsconfig.json) through
[`tsconfig.app.json`](../../projects/main-app/tsconfig.app.json). The workspace
configuration maps the alias from the workspace directory:

```json
{
  "compilerOptions": {
    "paths": {
      "@common-model": ["./functions/src/models/index.ts"]
    }
  }
}
```

The backend has its own [`functions/tsconfig.json`](../../functions/tsconfig.json).
It declares the same alias relative to the `functions` directory:

```json
{
  "compilerOptions": {
    "paths": {
      "@common-model": ["./src/models/index.ts"]
    }
  }
}
```

Although the relative paths differ, both point to the same file:
[`functions/src/models/index.ts`](../../functions/src/models/index.ts). That
file creates the two named namespaces by re-exporting the existing model
barrels:

```ts
export type * as Api from './api/index';
export type * as Model from './domain/index';
```

For example, `Api.QueryDashboardRequest` comes from
[`api/query-dashboard.api.ts`](../../functions/src/models/api/query-dashboard.api.ts) through
[`api/index.ts`](../../functions/src/models/api/index.ts), while `Model.Site`
comes from [`domain/site.ts`](../../functions/src/models/domain/site.ts) through
[`domain/index.ts`](../../functions/src/models/domain/index.ts). The shared
entry point groups the types; it does not copy their definitions.

**Reminder:** `paths` helps TypeScript locate modules; it does not make Node
resolve aliases at runtime. Use `import type` for this entry point so the
import disappears from the generated JavaScript.

| File | All models to move or define |
|---|---|
| `functions/src/models/index.ts` | Type-only entry point exposing the `Api` and `Model` namespaces through `@common-model`. |
| `functions/src/models/domain/site.ts` | Move `Customer`, `Region`, `Contact`, and `Site`, retaining their fields and exposing them as `Model.Customer`, `Model.Region`, `Model.Contact`, and `Model.Site`. |
| `functions/src/models/domain/dashboard.ts` | Move `CallStatus`, `Priority`, `SlaFilter`, `TechnicianFilter`, `ReferenceOption`, `Diagnosis`, `DashboardCallRow`, `DashboardFilters`, `DashboardSort`, `DashboardQuery`, and `DashboardCounts`, exposed through `Model`. Add `UtcDateRange` and a creation-date range to `DashboardFilters`; retain `DashboardCounts.scheduledToday`. Replace the existing `ReferenceConfiguration` aggregation with the metadata API response type. |
| `functions/src/models/domain/index.ts` | Type-only barrel exporting every domain type from `site.ts` and `dashboard.ts` for namespace imports as `Model`. |
| `functions/src/models/api/get-application-metadata.api.ts` | Define the metadata response; this operation has no application input. |
| `functions/src/models/api/get-dashboard-counts.api.ts` | Define the dashboard counts request and response. |
| `functions/src/models/api/query-dashboard.api.ts` | Define the dashboard query request and response. |
| `functions/src/models/api/index.ts` | Type-only barrel exporting every API request, response, and supporting payload type for namespace imports as `Api`. |

Move the existing `DashboardRequest` shape to `Api.QueryDashboardRequest` and
the existing `DashboardPage` shape to `Api.QueryDashboardResponse`, updating all
consumers. They are specific to the dashboard query operation, so do not put
them in the domain namespace or introduce duplicate input/result aliases.

Callable type names and logical payloads:

| Callable | Request type and logical data | Response type and logical data |
|---|---|---|
| `getApplicationMetadata` | No application input (`void`) | `Api.GetApplicationMetadataResponse`: sites and all application lookup tables |
| `getDashboardCounts` | `Api.GetDashboardCountsRequest`: UTC boundaries supplied by the client for today's local calendar date | `Api.GetDashboardCountsResponse`: object containing counts |
| `queryDashboard` | `Api.QueryDashboardRequest`: existing `DashboardRequest` shape | `Api.QueryDashboardResponse`: existing `DashboardPage` shape |

Use named response object types so response fields can expand without changing a
direct-value API. A trivial boolean, string, or number result may be returned
directly. `QueryDashboardResponse` is already an object, so it does not need
an additional wrapper. The agreed response and request shapes are:

```ts
export interface GetApplicationMetadataResponse {
  readonly sites: readonly Model.Site[];
  readonly callTypes: readonly Model.ReferenceOption[];
  readonly diagnoses: readonly Model.Diagnosis[];
  readonly customerReports: readonly Model.ReferenceOption[];
  readonly quickChoices: readonly string[];
  readonly awaitingSubtypes: readonly Model.ReferenceOption[];
  readonly technicians: readonly Model.ReferenceOption[];
}
export interface GetDashboardCountsRequest {
  readonly scheduled: {
    readonly fromUtc: string;
    readonly toUtcExclusive: string;
  };
}
export interface GetDashboardCountsResponse { readonly counts: Model.DashboardCounts; }
export interface QueryDashboardRequest {
  readonly query: Model.DashboardQuery;
  readonly page: { readonly limit: number; readonly continuation: string | null };
}
export interface QueryDashboardResponse {
  readonly rows: readonly Model.DashboardCallRow[];
  readonly total: number;
  readonly continuation: string | null;
}
```

In the API model file, import the domain types as `Model`. Timestamps are
ISO 8601 UTC strings ending in `Z`; the client converts selected local date
ranges into exact UTC boundaries.
Relative date presets depend on the date being filtered: scheduling presets
look forward, while creation-date presets look backward. The user clarified that
a quick choice fills date pickers rather than maintaining a rolling filter:
for example, on December 27 the 24-hour choice can select local midnight
December 27 to local midnight December 28. The scheduled-calls card counts appointments
on the same local calendar date.

The metadata is an API response, not a `Model.ApplicationMetadata` domain
entity. Its fields contain the existing domain entities and lookup types.
Load it in one request after login; the mock ignores auth, while a future
implementation may use auth to tailor metadata by user.

Date-range additions to the domain model:

```ts
export interface UtcDateRange {
  readonly fromUtc: string | null;
  readonly toUtcExclusive: string | null;
}
export interface DashboardFilters {
  readonly statuses: readonly CallStatus[];
  readonly priorities: readonly Priority[];
  readonly sla: readonly SlaFilter[];
  readonly siteIds: readonly string[];
  readonly regionIds: readonly string[];
  readonly customerIds: readonly string[];
  readonly callTypeIds: readonly string[];
  readonly technicians: readonly TechnicianFilter[];
  readonly billable: readonly boolean[];
  readonly scheduled: UtcDateRange | null;
  readonly opened: UtcDateRange | null;
  readonly text: string | null;
}
```

`scheduled` filters `scheduledAt`; `opened` filters the creation timestamp
`openedAt`. A `null` range means no filter. Empty endpoints are represented by
`null`; if both endpoints are `null`, treat the range as no filter. When a
range is active, a call without the corresponding timestamp does not match it.
Apply scheduling and creation filters together with the existing AND rules.

Update all client imports of the moved types, including the API contract, dashboard
component and helpers, filter bar/options, grid, dashboard slice/store/updaters,
and view-model files. Update backend mock imports as the files move. Check all
imports rather than relying solely on this list. Adapt
`projects/main-app/tsconfig.app.json` or other build configuration only if
necessary to type-check imports outside `src`; retain `functions/tsconfig.json`'s
backend `rootDir` and verify both Angular and Functions builds. Import only the
`@common-model` type-only entry point in browser code; never import the Functions
entry point, fixtures, or server runtime modules. Ensure those runtime modules
and fixtures do not appear in the browser bundle.

### Backend files, functions, and objects

| File | Contents |
|---|---|
| `functions/src/index.ts` | Keep `setGlobalOptions`; remove `emulatorHealth`; export `getApplicationMetadata`, `getDashboardCounts`, and `queryDashboard` as `onCall` handlers. Each delegates payload validation and passes the request, signal, and operation to `handle`, which creates the API and runs the operation. No filtering, fixture generation, counts, or pagination implementation here. |
| `functions/src/api/api.ts` | Export `BackendApi` and `api(auth, signal?)`. Use the callable SDK's auth type, including the unauthenticated possibility, rather than a client model or invented auth shape. Accept auth but do not use it or enforce authentication. Use the optional disconnect signal for cooperative cancellation. |
| `functions/src/api/mock/mock-data.json` | Store the complete fixed synthetic dataset as `metadata: Api.GetApplicationMetadataResponse` and `dashboardCalls: Model.DashboardCallRow[]`. Dates span 2023 through April 30, 2027; the latest date is a technician appointment. The emulator and deployed Functions use the same file. |
| `functions/src/api/mock/mock-data.ts` | Import the JSON as `unknown` and use type guards to validate its complete shape and domain enum values at startup, exposing typed `mockApplicationMetadata` and `mockDashboardCalls` without unsafe assertions. Fail explicitly on invalid fixture data. Enable `resolveJsonModule` in `functions/tsconfig.json` and verify the referenced JSON is emitted alongside the compiled module under `functions/lib`. |
| `functions/src/api/mock/dashboard-query.ts` | Move `queryMockDashboard`, `countMockDashboard`, and private helpers `matches`, `sortValue`, `compareRows`, `readContinuation`, and `Continuation`. Use the fixed dataset and the count boundaries described below. |
| `functions/src/api/mock/mock-delay.ts` | Move the existing random delay distribution to the backend; accept the optional server disconnect signal and cancel the timer when it aborts. |
| `functions/src/api/validation.ts` | Add `validateGetDashboardCountsRequest` and `validateQueryDashboardRequest`, plus any private type guards needed to check nested input. Return typed values after validation or throw `HttpsError('invalid-argument', ...)`. The metadata operation does not require a request payload. |

`BackendApi` exposes these logical methods, returning Promises. The count method
accepts client-supplied UTC boundaries; the metadata method takes no argument:

```ts
interface BackendApi {
  getApplicationMetadata(): Promise<Api.GetApplicationMetadataResponse>;
  getDashboardCounts(request: Api.GetDashboardCountsRequest): Promise<Api.GetDashboardCountsResponse>;
  queryDashboard(request: Api.QueryDashboardRequest): Promise<Api.QueryDashboardResponse>;
}

function api<T>(auth: CallableRequest<T>['auth'], signal?: AbortSignal): BackendApi;
```

`api(auth, signal)` builds the mock API object for both emulator and deployed execution.
Firebase's `auth` type is independent of the request payload type, so passing
only `request.auth` does not infer a specific `T`. The shared handler infers
`T` from the full callable request and passes it to `api`. Request data still
requires validation at the callable boundary.
Its methods own the behavior now in `MockApiService`: return synthetic sites and
configuration together, calculate counts, and query dashboard calls, including any
simulated delay. They pass the relevant shared mock data into
`countMockDashboard` or `queryMockDashboard` where appropriate. There is no
environment-based implementation switch in this step. Pass `request.auth` to
`api()` but do not inspect it or require authentication. The security strategy
will be decided later. These mock API callables are therefore accessible
without signing in, including when deployed.

#### Fixed mock dataset and calendar behavior

- Store mock sites, reference configuration, and dashboard rows in one JSON
  file. Its contents and dates do not change automatically. Every Functions
  instance reads the same data; do not generate or shift rows at runtime.
  Retain the current dataset scale (100 sites, 50 technicians, and 1,286 calls)
  and coherent synthetic relationships. Spread timestamps from 2023 through
  April 30, 2027; the latest timestamp is an assigned technician appointment.
- Preserve the existing stable IDs, lookup order, varied statuses and
  priorities, nullable SLA/schedule/technician fields, duplicate technician
  labels, and mixed Hebrew/Latin labels. Each row's site,
  customer, region, call type, diagnosis, technician, and Awaiting subtype
  must agree with the corresponding metadata; diagnosis must belong to its
  row's call type. Include representative past and future scheduled dates.
  The `atRisk` and `billable` values remain mock-only fixture values.
- Continue to filter and sort the complete fixed dataset before slicing it.
- Keep the existing continuation's `query`, `offset`, and `asOf`. For a later
  page, validate it against the request and use the same `asOf` for SLA
  filtering on all pages. No server-local state, database, continuation expiry,
  or client inspection of tokens is needed.
  Require `asOf` to be a nonnegative safe-integer millisecond timestamp within
  JavaScript's valid `Date` range, and reject malformed values explicitly.
- Preserve the current cursor algorithm: serialize the validated query with
  `JSON.stringify`, store it with `offset` and `asOf` as URI-encoded JSON, and
  reject a malformed cursor, a query mismatch, a non-positive/non-safe-integer
  offset, or an offset beyond the matching dataset. A first page uses the
  current server time as `asOf`; a continuation reuses its original `asOf`.
  The cursor is opaque to clients. Validation constructs query objects in a
  consistent field order so an unchanged request produces the same key.
- Counts use the fixed data and current time for SLA counts. For the scheduled
  card, compare scheduled timestamps with the client-supplied UTC bounds for
  today's local calendar date: `fromUtc <= scheduledAt < toUtcExclusive`. Only
  count calls with scheduling status, as the current implementation does.
- `countMockDashboard` receives the fixed rows, current time, and validated
  UTC boundaries. Reject invalid timestamps or `fromUtc >= toUtcExclusive` as
  `invalid-argument`; do not infer a time zone from the Functions host.
- The client calculates exact UTC boundaries for relative date presets and
  selected local date ranges; the backend compares timestamps and does not
  infer a time zone or interpret labels such as “today.”
- Add creation-date filtering alongside scheduling-date filtering. The client
  computes forward UTC ranges for scheduling presets and backward UTC ranges
  for creation presets; the server receives only ranges and applies them to
  `scheduledAt` and `openedAt` respectively. Either range may have no start or
  no end. When present, the start is inclusive and the end exclusive:
  `fromUtc <= timestamp < toUtcExclusive`.
- A quick date choice fills the date pickers; the applied selection is a date
  range, not a persistent moving preset. Keep the latest query result and do
  not poll or automatically refresh data as time passes. For example, the
  24-hour choice on December 27 fills a range from local midnight on December 27
  to local midnight on December 28.
- Calculate a quick choice when the user clicks it. Applying the popup uses
  the dates displayed in its pickers, without silently recalculating them.
- Manual refresh keeps the selected date range, starts again at page one, and
  discards the old continuation. Subsequent pages reuse the exact same query
  and the new continuation; neither refresh nor pagination recalculates a quick
  choice.
- Preserve current card semantics: counts are global and independent of the
  selected filters. Clicking any card clears the existing status, free-text,
  and field filters before applying that card's visible conditions; preserve
  the current sort. The scheduled-today card applies scheduling status and
  today's local date. A count is a snapshot from its last load; it does not
  automatically refresh when the date or clock changes.
- Keep the current triangular simulated delay (50–700 ms, peak 200 ms) once
  per backend API method. It adds to actual network and runtime latency.

Validate actual input at runtime: TypeScript generics are not validation.
Preserve the 1–1,000 integer limit, valid scheduled and creation ranges, query-specific opaque
continuations, sort/filter behavior, and explicit failures. Reject invalid
requests with callable errors such as `invalid-argument`; handle unexpected
failures as failures without exposing stack traces or sensitive data. Do not
trust a continuation simply because it was returned by a previous request.
Validate all required
fields and runtime types, the enumerated filter and sort values, date ranges,
integer page limits and continuation structure before using them. Map malformed
requests and continuations to `invalid-argument`; log unexpected failures
without exposing raw details to clients.

Validate request data at the callable boundary as `unknown`, including nested
objects, required fields, arrays, discriminated technician filters, enum
values, boolean values, and nullable strings. A supplied UTC timestamp must
be a valid ISO 8601 UTC value ending in `Z`; reject unparseable dates and a
non-increasing pair of bounds. Accept missing range endpoints only as `null`
within a range object; normalize a range with both endpoints `null` to `null`
before filtering and constructing the cursor key. Ignore additional object
fields rather than treating them as filter conditions. Map validation and
continuation failures to `HttpsError('invalid-argument', ...)`; let existing
`HttpsError`s propagate and log unexpected failures before returning
`HttpsError('internal', ...)`.

### Client services and wiring

| File | Contents |
|---|---|
| `projects/main-app/src/app/api/api.service.ts` | Keep `ApiContract` and `API_SERVICE`, with `ApiService implements ApiContract`. The service uses the provided AngularFire `Functions` instance, creates typed callables per request, adapts cancellation, and unwraps counts for existing consumers. |
| `projects/main-app/src/app/api/api.providers.ts` | Keep `provideApi()`, returning a `Provider[]` containing `{ provide: API_SERVICE, useClass: ApiService }`. Use `@Service({ autoProvided: false })` on `ApiService`; do not create duplicate instances. |
| `projects/main-app/src/app/api/mock/` | Move the data/query files as above and remove the obsolete client `MockApiService` and mock delay after their replacements are wired. No mock data or query logic remains in the browser. |
| `projects/main-app/src/app/app.config.ts` | Keep `provideApi()` and existing `withFirebaseFunctions(region, useEmulators)` registration; modify only if wiring actually requires it. |

`ApiService` callable types:

| Callable name | Generic request / response | Public Promise method |
|---|---|---|
| `getApplicationMetadata` | `void`, `Api.GetApplicationMetadataResponse` | `getApplicationMetadata(signal?: AbortSignal): Promise<Api.GetApplicationMetadataResponse>` |
| `getDashboardCounts` | `Api.GetDashboardCountsRequest`, `Api.GetDashboardCountsResponse` | `getDashboardCounts(request: Api.GetDashboardCountsRequest, signal?: AbortSignal): Promise<Model.DashboardCounts>` |
| `queryDashboard` | `Api.QueryDashboardRequest`, `Api.QueryDashboardResponse` | `queryDashboard(request: Api.QueryDashboardRequest, signal?: AbortSignal): Promise<Api.QueryDashboardResponse>` |

The private call helper creates a callable using the matching deployed export
name, Firebase `httpsCallable<Request, Response>` generics, and that request's
signal. It returns the result's `data`; SDK rejections propagate. The counts
method unwraps `counts`. No-input methods invoke their callable **without a
payload argument**. The SDK serializes an omitted value as `null` on the wire;
the application does not explicitly send `null` or an empty object. The
service does not convert errors to success-shaped defaults.

`ApiContract` exposes these application-facing methods:

```ts
getApplicationMetadata(signal?: AbortSignal): Promise<Api.GetApplicationMetadataResponse>
getDashboardCounts(request: Api.GetDashboardCountsRequest, signal?: AbortSignal): Promise<Model.DashboardCounts>
queryDashboard(request: Api.QueryDashboardRequest, signal?: AbortSignal): Promise<Api.QueryDashboardResponse>
```

The dashboard store calculates today's local calendar boundaries once each time
the counts resource loads, converts them to UTC, and supplies
`{ scheduled: { fromUtc, toUtcExclusive } }` to `ApiService.getDashboardCounts`.
The API and backend do not calculate “today.” Clicking the card calculates the
then-current local date and applies it with scheduling status to the grid,
using only filter values a user can set manually. As with all other counts,
the displayed card remains the last loaded snapshot until an explicit counts
reload; if midnight has passed since that load, it can describe the previous
day until refreshed. The existing scheduling filter
uses forward-looking presets; add a separate creation-date filter whose presets
look backward. The client calculates both kinds of range before calling the
backend.

For custom ranges, both filter popups accept **dates only**, and the client
converts local date boundaries to UTC; either date may be omitted. Both dates
shown in the UI are inclusive: convert the To date to midnight at the beginning
of the following local day to obtain the API's exclusive upper bound. Do not
assume every local day lasts exactly 24 elapsed hours across daylight-saving
changes; no special compensation is needed. A 7- or 30-day quick choice
includes today: scheduling fills today through 6 or 29 days ahead, while
creation fills 6 or 29 days ago through today.

Directly affected dashboard code:

| File | Planned change |
|---|---|
| `metadata/store/metadata.store.ts` | Load `getApplicationMetadata` once after login and store the result in the metadata slice. Clear it when the user changes, and apply a resource result only if it still belongs to the current session. Keep retry, sign-out cleanup, and stale-session protection. Exclude the UID from DevTools state. |
| `service-calls/dashboard-helpers.ts` | Keep `localDateValue` and `utcDateRange`; update quick choices to populate inclusive date-only picker values: today plus the next or previous 6/29 calendar dates as appropriate. Add `todayScheduledRange(now: Date)` returning the required non-null UTC bounds for the scheduled count; derive both local midnights from the same `now` and convert with `toISOString()`. |
| `service-calls/store/dashboard.slice.ts` and `dashboard.updaters.ts` | Add `opened: null` to empty filters and store independent scheduling and creation date selections so either filter can be edited or cleared without changing the other. Applied state records the selected dates and UTC query bounds, not a moving quick-choice rule. |
| `service-calls/store/dashboard.store.ts` | In the counts loader, capture one `Date`, call `todayScheduledRange`, and pass the resulting request and resource abort signal to `getDashboardCounts`. Update both date-selection states and query generations; retain the current stale-response and identity protections. |
| `service-calls/filters/store/filter.vm-builder.ts` | Consume `Api.GetApplicationMetadataResponse` directly instead of `Model.ReferenceConfiguration`; build options and separate date summaries for the creation and scheduling filters. The component-scoped filter store now combines these view models with the dashboard's applied state. |
| `service-calls/filters/filter-bar.component.ts` and `filter-bar.component.html` | Reuse the existing date popup controls for both filters, including date-only custom inputs, direction-specific quick choices, validation, apply, and clear behavior. Quick choices fill the pickers once; applying uses those displayed dates. |
| `service-calls/dashboard.component.ts` and `service-calls/store/dashboard.vm-builder.ts` | Preserve the scheduled-today card and its existing snapshot presentation; clicking it applies the current local date and scheduling status. |

No new reusable widget is required. Preserve accessibility, keyboard focus,
existing filters, and the behavior of unrelated dashboard controls.

Use this concrete date-state and interaction design:

```ts
interface DashboardDateSelection {
  readonly from: string; // local YYYY-MM-DD or '' for an open start
  readonly to: string;   // local YYYY-MM-DD or '' for an open end
}
interface DashboardDateSelections {
  readonly scheduled: DashboardDateSelection | null;
  readonly opened: DashboardDateSelection | null;
}
```

- Replace the single `dateSelection` in `DashboardSlice` with
  `dateSelections`, initially `{ scheduled: null, opened: null }`. Remove the
  saved preset from applied state. Update `queryChanged`, `replaceQuery`,
  `setFilters`, `presetFilters`, sorting, refresh, identity reset, and all their
  call sites to preserve or reset both selections together with their matching
  `filters.scheduled` and `filters.opened` bounds.
- Opening either date popup initializes its shared draft inputs from that
  filter's own selection; opening an unset filter shows two empty inputs.
  Choosing a quick choice calculates picker values once, in the appropriate
  direction. Editing a date changes only the draft. Apply validates the
  displayed values, converts them with `utcDateRange`, updates only that
  filter's selection and bounds, and starts page one. If both values are empty,
  store `null` for that selection and its bounds. A reversed range remains
  invalid and is not applied. Dismiss without Apply leaves the query unchanged.
- Clearing one date chip clears only that selection and filter. Clear all and
  identity change reset both. Dashboard cards reset both before applying
  their existing conditions; only the today card creates a scheduled selection.
  Preserve the existing focus restoration after applying or clearing a chip.
- Keep any quick-choice highlight local to the open popup only; it must never
  cause Apply or a later refresh to recalculate dates. Preserve the existing
  minute timer that updates local presentation of SLA state, but it must not
  issue requests, refresh counts, or alter applied date ranges.

#### Cancellation

The installed Firebase client SDK accepts an `AbortSignal` in the options passed
when creating an `httpsCallable` reference. Aborting that signal terminates the
underlying HTTP request. The installed v2 Functions SDK also exposes
`response?.signal` as the handler's optional second parameter; it signals
disconnect or premature termination. Server code must cooperate with that
signal: cancellation does not automatically stop arbitrary work.

The client creates the callable immediately before each invocation so each
request receives its own signal. `ApiService` uses the shared
`invokeFirebaseCallableWithAbort` helper from `lib/firebase` because the SDK may
still be obtaining auth headers before its HTTP request is listening to the signal.
The helper supplies the signal to the callback that creates the callable:

1. With no signal, invoke normally. If already aborted, reject with
   `DOMException('Aborted', 'AbortError')` without starting the callable.
2. Otherwise attach a one-shot abort listener before invoking the callback.
   The callback creates and invokes the per-request callable with the same
   signal. An abort immediately rejects the wrapper with `AbortError`; do not
   invoke the callback if cancellation has already settled the wrapper.
3. Observe both resolution and rejection of the underlying Promise even after
   the wrapper has settled. Settle the wrapper only once and remove the abort
   listener on every settlement, including a synchronous callback failure. If Firebase reports `functions/cancelled`
   and the supplied signal is aborted, report `AbortError`; otherwise
   propagate the original error unchanged.

Retain the stores' existing guards: the wrapper provides prompt client
cancellation, not a guarantee that backend execution has stopped.

The server passes `response?.signal` as the second argument to `api()` and on
to the abortable mock delay. Check it before starting and after completing
synchronous query work; synchronous work cannot be forcibly interrupted. Retain
the store identity/generation guards and verify actual emulator behavior: a
disconnected client is not a guarantee that all backend work has stopped.

### Directly related documentation and configuration

- Update [`README.md`](../../README.md), [`api.instructions.md`](../../.github/instructions/api.instructions.md),
  and [`firebase-environments-and-deployment.md`](../firebase-environments-and-deployment.md)
  to describe backend-owned models and mocks, callable operations, auth and
  cancellation semantics, emulator/remote selection, delay, and limitations.
- Update the [dashboard specification](../spec/01%20Service%20Call%20Dashboard.md)
  to include the creation-date filter and its position, the direction of each
  quick date choice, and the agreed local-date/UTC-boundary behavior. Identify
  any existing design illustrations that become misleading during review.
- Treat the earlier plans as historical milestones; add a short supersession note
  where their client-mock guidance could be mistaken for current architecture.
- No extra dependencies are planned: Firebase client and Functions SDKs already
  exist. Enable `resolveJsonModule` for the backend fixture as described above;
  adjust other build scripts or TypeScript configuration only if verification
  demonstrates a need.
- Leave deployment automation unchanged. The user controls when changes are
  merged into `deploy-dev` or `deploy-prod`; the existing workflow deploys on
  pushes to those branches. Do not deploy or merge during implementation.
  Existing deploy scripts use `--force`, so the deployment-test
  `emulatorHealth` function is removed from the target project on deployment.

## Implementation sequence

1. Move shared model types into the `Api` and `Model` groups and update type-only
   namespace imports. Add both barrels and the named callable types, including
   the specified no-input, response, and time-zone shapes.
2. Put synthetic fixtures in the fixed backend JSON file and move pure query/count
   helpers to the backend. Preserve synthetic data relationships and the existing
   dashboard query semantics.
3. Implement `BackendApi`, `api(auth, signal)`, request validation, and the specified
   delay. Pass auth without using it. Export three thin callable handlers; remove health.
4. Add concrete `ApiService`, cancellation adaptation, and
   provider wiring. Remove the obsolete browser mock and update imports.
5. Add the creation-date filter and update date quick choices, metadata loading,
   count requests, and their related stores and views.
6. Update related documentation and run the checks below. Address failures
   caused by the change before considering the migration complete.

## Verification and acceptance

- Build both sides using `npm run ci:build:dev` and `npm run ci:build:prod`.
  Confirm Functions compiles with its existing `lib/index.js` entry point,
  confirm both sides can import the `Api` and `Model` type namespaces, and
  confirm the client does not bundle backend mock fixtures. Check that
  `functions/lib/api/mock/mock-data.json` exists and can be loaded by the
  compiled backend, and that `firebase.json`'s Functions ignore list does not
  exclude it from deployment packaging.
- Do not create or run unit tests. Verify the callable response shapes,
  validation errors, limits, cursor integrity, fixed-fixture relationships,
  sorting and pagination using end-to-end callable requests against an isolated
  emulator when safely available. Exercise calendar boundaries and DST using
  browser-level checks with an explicit timezone.
- Verify scheduled and creation ranges independently and together, with missing
  boundaries and exact inclusive-start/exclusive-end matches; verify forward
  versus backward one-, seven-, and 30-calendar-day quick choices and date-only
  custom ranges across daylight-saving transitions. Verify that applying a
  quick choice uses the dates displayed in the popup, and that manual refresh
  and every page keep the selected range. Verify there is no automatic polling.
- Exercise the local Auth and Functions emulators end to end when safely
  available: sign in, load references/counts, query first and later dashboard
  pages, change filters/sorts during an in-flight call, retry an error, and
  sign out or switch identity while requests are pending. Verify callable
  request/response serialization, auth forwarding, and successful unauthenticated
  access to the mock API. Confirm stale metadata from a prior uid or epoch
  never appears for the next identity. Do not stop or replace processes in a
  shared environment without permission; if end-to-end execution is blocked,
  report it explicitly rather than claiming it passed.
- Verify abort before invocation and during a request, listener cleanup, late
  failures, and stale-response/session isolation according to the specified
  cancellation guarantee. Confirm `emulatorHealth` is no longer exported.
- Verify local requests hit the emulator and remote configurations target their
  configured project and `me-west1`; do not test against or deploy to a remote
  environment without authorization. Confirm the UI retains its existing
  loading, empty, retry, and error behavior.
- Confirm the emulator and deployed Functions use the same `api(auth, signal)` mock
  implementation and that no database-backed or environment-selected
  implementation has been introduced.

## Review decisions

### Confirmed

- The domain namespace is `Model`; the callable request/response namespace is
  `Api`.
- Load all application metadata in one callable after login. Its lookup tables
  belong directly to the response type, not a separate domain metadata type;
  a future backend may tailor them to the authenticated user.
- Keep dashboard counts and paginated dashboard queries as separate callables.
- The three callable request and response shapes above are confirmed.
- Use named response object types for extensibility; a truly trivial boolean,
  string, or number result may be returned directly.
- Pass callable auth to `api()` but do not use it or enforce authentication;
  determine the security strategy later.
- Store the mock dataset in one fixed JSON file with dates covering a large
  period, from 2023 through April 30, 2027. The latest date represents a
  technician appointment. Do not generate or change the dataset at runtime.
- All backend timestamps are UTC. The client handles local time and supplies
  exact UTC boundaries for date-range filtering.
- Scheduling-date quick choices look forward and creation-date choices look
  backward. The client computes the range shown in the date pickers and sends
  UTC boundaries to the server. Add a creation-date filter in this step.
- Users choose dates, not times, for custom ranges. Convert those local dates
  into exact UTC timestamp boundaries before sending them to the backend. Both
  dates shown in the UI are inclusive; the API end is the next local midnight.
- Seven- and 30-day quick choices include today: scheduling extends forward
  by another 6 or 29 dates, and creation extends backward by the same amounts.
- Use local calendar boundaries normally across daylight-saving changes, even
  when the resulting UTC interval is an hour shorter or longer.
- Date ranges can omit either boundary. Supplied starts are inclusive and
  supplied ends are exclusive, matching the existing API convention.
- The scheduled-calls card counts today's local calendar date (midnight to
  midnight) and sets only filter values users can also set manually.
- Do not poll or automatically refresh the dashboard. Keep the latest query
  result. Quick choices fill the date pickers; the selection is a date range,
  not a persistent moving preset.
- Keep the existing simulated 50–700 ms delay in the backend mock.
- Use per-request typed callable factories so each invocation gets its own
  cancellation signal. Pass the backend disconnect signal to `api()` and
  cooperate with it.
- Invoke no-input callables without a request payload or forced empty object.
- Remove the deployment-test `emulatorHealth` callable.
- Leave branch-triggered deployment unchanged; the user controls when versions
  are merged and deployed.

## Implementation summary

### 1. Follow one request

The Angular stores inject `API_SERVICE`. `ApiService` creates a typed callable
for each operation using the existing regional Firebase instance. The shared
`handle` function creates the API with the
request's auth and disconnect signal, then runs the callable's operation
inside the error boundary. The operation validates untrusted input before
passing it to the API; it does not implement query logic.
For example:

```ts
private call<Request, Response>(name: string, request: Request, signal?: AbortSignal): Promise<Response> {
  return invokeFirebaseCallableWithAbort(async (callSignal) => {
    const callable = runInInjectionContext(this.injector, () => httpsCallable<Request, Response>(
      this.functions, name, { signal: callSignal },
    ));
    return (await (request === undefined ? callable() : callable(request))).data;
  }, signal);
}
```

The wrapper passes the same signal to the callable. Creating the callable inside
the injection context preserves AngularFire's requirements, while the
no-input branch avoids sending a payload argument.

On the server:

```ts
export const queryDashboard = onCall<Api.QueryDashboardRequest, Promise<Api.QueryDashboardResponse>>((request, response) =>
  handle(request, response?.signal, (backendApi) =>
    backendApi.queryDashboard(validateQueryDashboardRequest(request.data))));
```

The type-only `Api` and `Model` namespaces are owned by the backend and imported
through `@common-model` by both sides. TypeScript types disappear at runtime: they do not
validate incoming JSON, so the callable boundary checks nested values and
constructs the normalized query in a consistent order.

### 2. Understand the synthetic data

One checked-in JSON fixture contains 100 sites, 50 technicians and 1,286 calls.
The loader checks its shape and enum values before exposing it; Functions
compilation emits the JSON alongside the compiled module. The same mock runs
in the emulator and when deployed. Its IDs and labels are synthetic; it is
not a database or a source of production business rules. The latest fixture
timestamp is a technician appointment on April 30, 2027.

The query filters and sorts all matching rows before slicing a page. An opaque
continuation carries the normalized query, offset and original SLA `asOf` time;
the next request must have the same query. Never derive authorization from a
cursor: these mock callables currently forward auth but do not enforce it.

### 3. Work with dates, not rolling presets

The dashboard keeps two independent date selections: one for creation and one
for scheduling. A quick choice fills the date inputs at the moment it is
clicked; Apply uses those displayed values, so refreshing or loading another
page does not silently move the range.

For example, the current client converts inclusive local dates into a
half-open UTC interval:

```ts
const bounds = utcDateRange('2026-12-27', '2027-01-02');
// fromUtc is local midnight on December 27 expressed in UTC;
// toUtcExclusive is local midnight on January 3 expressed in UTC.
```

**Reminder:** calculate the next local midnight as a calendar date, not by
adding 24 elapsed hours; daylight-saving transitions can change the length of
a local day. The current mock combines both ranges with the other filters:

```ts
dateMatches(row.scheduledAt, filters.scheduled) &&
  dateMatches(row.openedAt, filters.opened)
```

The UI uses forward-looking scheduling choices and backward-looking creation
choices, each including today. Clearing one date leaves the other intact.
Counts remain global snapshots. For the scheduled-today card, the browser
supplies local midnight and the following local midnight in UTC; the server
does not infer the browser's timezone.

### 4. Cancellation and error handling

Each invocation creates a callable with its own abort signal. The shared
`invokeFirebaseCallableWithAbort` helper listens before starting the invocation,
so cancellation can settle promptly even while Firebase is preparing headers.
The helper passes the signal to the callable callback. Backend delay and
query code cooperate with the disconnect signal; synchronous computation
cannot be forcibly interrupted. Identity, epoch and generation guards still
prevent a stale response from updating a new session or query.

The handlers preserve `invalid-argument` errors and log unexpected failures
before returning a generic internal error. Metadata loads once per authenticated
session and combines sites with lookup tables in one response. There is no
polling or automatic midnight refresh.

### 5. Verification reminders

Build both application configurations and Functions; confirm the fixture is
present in `functions/lib` and absent from browser bundles. Exercise the
callables and dashboard through an isolated or explicitly authorized emulator.
Check date ranges across DST, pagination and cursor errors, cancellation, retry,
and identity changes. No unit-test files or unit-test runs are required.

### 6. Separate filter state from its presentation

The component-scoped filter store keeps only the current editing draft in its
slice. Applied filters remain in `DashboardStore`; metadata remains in
`MetadataStore`. Option lists, chip summaries and date validation are derived
from those sources, so they are not stored as additional copies. Metadata
options are calculated separately and reused while only the applied filters
change.

The draft is a discriminated union: an option draft holds selected IDs, a text
draft holds text, and a date draft holds its range and chosen preset. Closing a
popup discards that draft; applying it updates the dashboard only when the
result differs. An unchanged Apply therefore preserves loaded pages.

Signal Forms bind the inputs to writable linked signals. Their setters write
back to the store rather than keeping a second editable copy:

```ts
text: linkedSignal(() => draftText(store.editing()), {
  set: (value) => store.setText(value),
})
```

Keep focus and DOM references in the component; they are not filter data.
