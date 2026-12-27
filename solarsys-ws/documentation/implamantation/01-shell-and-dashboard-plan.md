# Shell and dashboard implementation plan

> Historical milestone: client-side mock guidance below is superseded by
> [Step 02](./02-backend-mock-api-plan.md), which moves the mock to Functions.

## Part 1 — Summary

## Scope and inputs

Build the authenticated shell header and navigation, and the Service Calls dashboard
against the existing mock API. Follow the [application overview](./00%20Application%20Overview.md),
[dashboard](./01%20Service%20Call%20Dashboard.md) specification and their final-design
screens. Use the [implementation plan](./implementation%20plan.md) for additional
detail, but follow current repository rules and existing code where that draft
describes an outdated starting point.

Quick access, CSV export, the call wizard and call-detail dialogs are later
milestones, not part of this plan. Do not build quick-access or export UI, state
or APIs in this milestone.
Define the dialog route and refresh handoffs here; the shell and dashboard are not
complete for release until the call actions open the actual workflows. Do not
present nonfunctional controls as completed features. No real backend, other modules,
mobile layouts, or persisted dashboard filters are included.

## Build in order

1. **API and reference data.** Extend the existing `API_SERVICE`, readonly models
   and `MockApiService`; do not replace the authentication system or invent
   endpoints. Add the configured references, dashboard and count operations
   below, with coherent synthetic data and the shared mock delay.
2. **Session and shell.** Preserve `AuthStore`, the auth-aware router and requested
   URLs. Replace the placeholder home with a separate authenticated shell and a
   lazy Service Calls dashboard route; retain the root as the bootstrap/auth host.
   Start loading shared references when authentication establishes an identity,
   independently of navigation to any module. Activate the shell without waiting
   for that load; defer inner module navigation until the snapshot is ready. Keep
   the header and sign-out available during loading and retryable initialization
   errors.
3. **Dashboard.** Implement query state, cards, status controls, filters, table
   and paging, in that order. Each applied filter or sort change starts a
   new first-page query; older responses must never replace newer results.
4. **Dialog handoffs.** Define the later integration with routed dialogs; omit
   call and create actions until those dialogs exist. The future integration
   preserves dashboard state under dialogs and refreshes the current query from
   page one only after a confirmed create, edit or status transition.
5. **Verify.** Build and use existing tests and appropriate targeted checks; do not
   create `.spec.ts` files or component tests. Validate the specified desktop
   screens, keyboard operation, focus, AXE and WCAG AA, and the exact behavior
   listed below.

## State and services

| Owner | Scope and responsibility |
|---|---|
| Existing `AuthStore` and routing coordinator | Firebase session, logout and auth-aware navigation; keep sign-out errors explicit and preserve deep links on sign-in or expiry. |
| Reference-data store | Application singleton keyed to identity: start loading after login or session restoration, independently of module navigation. Load the complete sites and configured call types, diagnosis mappings, customer reports, quick choices, Awaiting subtypes and technicians; publish one shared snapshot only when all loads succeed. Derive lookup maps and filter options from it for all modules. |
| Dashboard store | Application singleton: applied filters, sort, rows, total, continuation, global counts, loading/error states and query generations. Use an Angular resource whose parameters map the applied filters, sort and session to the first-page API request; propagate its `AbortSignal` to the API. Preserve state while the SPA and authenticated identity remain the same; reset on refresh or identity change. |
| Global API service | Typed, asynchronous reads through `API_SERVICE`; components and stores never access mock fixtures directly. Keep the mock dataset coherent across operations and use synthetic data only. |
| Formatting helpers | Pure shared functions for Hebrew labels, dates, SLA display and filter summaries; keep domain logic out of generic widgets. |

Use the repository's signal-store file, resource, mutation and DevTools conventions.
Do not put credentials or sensitive values in transition labels. On sign-out,
expiry or identity switch, clear user-specific state and invalidate in-flight
loads so a previous session cannot repopulate it. Map failures to stable,
context-specific Hebrew messages, never raw errors.

Start reference initialization from the authenticated application/session layer,
not from the dashboard or a Service Calls route. Do not use a blocking resolver
or guard that prevents the shell itself from appearing. While initialization is
pending or retrying, keep the shell visible with a loading or error panel and
remember the requested inner destination. Only navigate to that destination once
the shared snapshot is ready; preserve deep links and do not expose partial data.

Keep the API Promise-based and accept an `AbortSignal` for cancellable reads.
When resource parameters change, pass its signal through the API and cancel the
previous first-page request. Make the mock API's shared delay abortable, clearing
its timer and rejecting on cancellation. Cancellation is not enough for an API
that ignores the signal: also guard commits by query/session generation. Treat
cancellation as cancellation, not a user-visible error. Manage Load more separately,
append only for the current query, and retain loaded rows and the continuation on
an append failure.

## Models and API operations

Extend `api/models` with readonly, stable-ID reference models and distinct call
row, dashboard query, sort, page and global counts
models. Reuse the existing site/customer/region/contact models; represent timestamps
in UTC and include Awaiting subtype, SLA target and server-provided at-risk state.
Use explicit optional/null fields, not display placeholders.

Add operations for: configured references; global counts including whether any
calls exist; and filtered and sorted call batches of up to 1,000 with total and
continuation. Document ordering, null handling,
pagination and errors on the contract. The mock API must actually apply every
dashboard filter and the requested sort to the complete mock dataset *before*
pagination, using the specified filter-combination, null and tie-break rules.
It returns the matching total and requested batch and supplies global counts
independent of filters. The dashboard and table must not filter or sort only the
loaded rows as a substitute for this behavior.
Mark any otherwise unspecified SLA,
Billable or dashboard text-matching rules as mock-only. Do not assume mock rules
are the eventual backend contract.

## Components and widgets

- **Authenticated shell:** brand stripe, LTR logo, active Service Calls navigation,
  user menu and module outlet. Omit quick access until its later milestone. Use the
  existing auth coordinator and `AuthStore.signOut()`; do not duplicate session
  state or the stripe.
- **Dashboard:** toolbar without CSV export, five summary-card actions, multi-select status controls,
  filter bar and grid. Split filter popups into short-list, searchable long-list,
  date and text content, with local drafts committed only by Apply or Clear.
  Keep the fixed control order and physical-left remove action when wrapping.
- **Grid:** reuse `LibTableModule` with stable call IDs, cell templates and
  `sortMode="external"`; the store/API own fetching, filtering, sorting and paging.
  Use the nine specified columns and explicit Load more. Address the table's
  existing keyboard/row-activation limitations and virtual-scroll focus during
  integration; do not assume `selectedChange` alone is an activation event.
- Reuse `LibButton`, `LibIcon`, `LibTextInput`, form-field controls and existing
  styles where appropriate. The user approved three new portable widgets:
  anchored popup, checkbox selection list and filter chip. Place them under
  `src/lib`, with independent CSS properties and defaults. Obtain separate
  approval for any other new or extracted portable widget; keep
  dashboard-specific components in the feature.

Use Hebrew RTL, direction isolation for mixed values, semantic controls and visible
focus. Use existing design tokens and correct the workspace maximum to 1920 px;
support widths from 1280 px and internal scrolling without mobile variants.

## Required behavior and verification

- Default to All statuses, no filters, opening time descending. Same-field values
  are OR; different fields, text and statuses are AND. Presets clear filters and
  apply their visible conditions without changing sort; counts remain global.
  Verify all five presets, status toggles, selected-value retention, option order,
  30-character chip summaries, date presets/ranges and literal long-list search.
- Sort the entire result set using the specified severity, null-last and call-number
  tie-break rules. Verify first-page replacement, stale responses, 1,000-row
  boundaries, append Retry retaining rows, and distinct no-calls/no-matches/error
  states. Do not poll or silently refresh.
- Verify initialization failure/retry and identity races, logout and deep-link
  behavior, screen states and supported widths.
  Use the existing test/build tools; include accessible keyboard and focus checks
  for the table, menus and filters.

## Decisions and integration gates

Dialog route/history and quick-access decisions remain deferred to those features.
The eventual dialog milestone must implement the specified Back/direct-link and
fresh-detail behavior and trigger the dashboard refresh handoff.

## Part 2 — Object-by-object implementation blueprint

The following objects are the intended implementation, not separate frameworks
or necessarily one file per model. Keep existing API and store organization.
Names below describe the contracts; choose names consistent with existing code.
Components use separate TypeScript, HTML and SCSS files. Follow current repository
rules if the older, full implementation plan differs from this milestone.

### 1. Models

Put API-facing readonly types under `app/api/models`. Use stable IDs for matching,
UTC timestamps as serializable values, and `null` for absent optional values.
Do not put Angular signals, Firebase SDK objects or presentation placeholders in
API models.

| Model | Required contents and purpose |
|---|---|
| Existing `Site`, `Customer`, `Region`, `Contact` | Reuse for the complete accessible site snapshot. Derive site, customer and region options from this snapshot; do not add filter-option API calls. |
| Reference configuration | Ordered call types, diagnosis-to-type mappings, customer-report values, quick-choice markers/order, configured Awaiting subtypes and technicians. Use stable IDs and display labels; retain server order where specified. It is shared with future call workflows. |
| Lifecycle status and priority | Five lifecycle statuses; Awaiting subtype is a separate configured value, not another filter status. Four fixed priorities: Critical, High, Medium and Low. |
| Dashboard call row | Stable call ID and number, opening timestamp, priority, SLA target or null, at-risk flag, lifecycle status and optional Awaiting subtype; site ID/name/code and region, customer, configured call type, diagnosis, Billable, technician or unassigned, and scheduled timestamp or null. Include the data needed by the grid and mock filters; do not treat a row as complete editable call details. |
| Dashboard filters | Statuses, priority values, SLA options, site/region/customer/type IDs, technician IDs plus an explicit Unassigned choice, Billable choices, scheduled UTC range and applied free text. Empty selections mean no restriction; use an explicit union for Unassigned rather than a magic ID that can collide with a technician. |
| Dashboard sort | A sortable field and `asc`/`desc`; map table column IDs to API fields explicitly. Default to opening timestamp descending. |
| Dashboard query | Applied filters and sort, including scheduled-date boundaries converted from the selected local calendar dates to UTC. The query contains all conditions, including preset conditions; there are no hidden preset flags. |
| Dashboard page request | Batch limit and opaque continuation or `null` for the first page. The dashboard requests batches of 1,000; never request more than 1,000. |
| Dashboard request | The dashboard query and page request together. Pass cancellation separately, not inside this serializable model. |
| Dashboard page | Rows, total matching count and an opaque continuation or `null`. The maximum batch size is 1,000. The client must not inspect or construct continuation values. |
| Global dashboard counts | Total calls, counts for each of the five statuses and counts for the five summary-card conditions. They are calculated across all calls accessible to the user, never from the loaded page or current filter. |

Keep component-only models near the dashboard: typed option IDs/labels/context,
the filter chip view model, popup drafts and the selected local calendar date
range/preset. Map these to the API query at the boundary. Distinguish an unapplied
popup draft from the applied store value.

Use a concrete API contract equivalent to the following; names may follow existing
conventions, but retain the separation and all fields:

```ts
type CallStatus = 'awaiting' | 'scheduling' | 'handled' | 'closed' | 'reopened';
type Priority = 'critical' | 'high' | 'medium' | 'low';
type SlaFilter = 'hasTarget' | 'noSla' | 'pastTarget' | 'atRisk';
type TechnicianFilter =
  | { readonly kind: 'technician'; readonly id: string }
  | { readonly kind: 'unassigned' };

interface DashboardFilters {
  readonly statuses: readonly CallStatus[];
  readonly priorities: readonly Priority[];
  readonly sla: readonly SlaFilter[];
  readonly siteIds: readonly string[];
  readonly regionIds: readonly string[];
  readonly customerIds: readonly string[];
  readonly callTypeIds: readonly string[];
  readonly technicians: readonly TechnicianFilter[];
  readonly billable: readonly boolean[];
  readonly scheduled: { readonly fromUtc: string | null; readonly toUtcExclusive: string | null } | null;
  readonly text: string | null;
}

interface DashboardSort {
  readonly field: 'openedAt' | 'priority' | 'slaTarget' | 'status' | 'site' | 'callType' | 'scheduledAt';
  readonly direction: 'asc' | 'desc';
}

interface DashboardQuery {
  readonly filters: DashboardFilters;
  readonly sort: DashboardSort;
}

interface DashboardPageRequest {
  readonly limit: number; // 1–1,000; the dashboard uses 1,000
  readonly continuation: string | null;
}

interface DashboardRequest {
  readonly query: DashboardQuery;
  readonly page: DashboardPageRequest;
}

interface DashboardPage {
  readonly rows: readonly DashboardCallRow[];
  readonly total: number;
  readonly continuation: string | null;
}
```

An empty array or `null` means that field is not filtered. `scheduled` contains
UTC boundaries rather than a hidden Today/Last-days flag; keep the selected preset
in the dashboard's display state. Convert an inclusive local From date to the
start of that local day and an inclusive To date to the start of the *following*
local day, then convert each boundary to UTC. The mock compares `>= fromUtc` and
`< toUtcExclusive`, omitting either comparison for an open boundary. Calculate
the following local calendar day before UTC conversion, rather than adding 24
hours, so daylight-saving transitions are respected.

Today and Last 7/30 days include today; the latter start 6/29 calendar days
before today. Resolve a relative preset when the user applies it and retain those
boundaries until it is reapplied, including across midnight, timezone changes and
other user-triggered queries. Do not refresh automatically. A continuation is
valid only for the query that produced it; reset it to `null` when filters or
sort change.

### 2. API operations

Extend the existing `ApiService` interface and `MockApiService`; all consumers
inject `API_SERVICE`. Existing `getSites` continues to return the complete site
snapshot. The following are logical operations, not HTTP endpoints:

| Operation | Input | Result and behavior |
|---|---|---|
| Complete sites | Cancellation signal for this read. | All accessible sites and contacts. Preserve existing model and callers while extending cancellation support. |
| Reference configuration | Cancellation signal. | All ordered configuration listed above. Together with sites, this forms one atomic client snapshot. |
| Global counts | Cancellation signal. | Global total, status counts and summary-card counts. Fail explicitly; never substitute zero for a failed request. |
| Query calls | Immutable `DashboardRequest` and cancellation signal. | `DashboardPage` with up to 1,000 rows, matching total and next continuation. Apply all filters and the full sort before slicing; preserve stable ordering across pages for an unchanged mock dataset. |

Use Promise-returning operations and pass the resource's `AbortSignal` through
to the mock delay. Cancellation rejects as an abort, clears any pending timer and
is not displayed as an error. For any caller without a signal, preserve the
existing delay behavior. Mock fixtures remain one coherent, synthetic in-memory
dataset, with varied lifecycle states, priorities, missing SLA/schedule/technician,
duplicate labels and mixed Hebrew/Latin values.

Implement mock filtering with OR inside a field and AND between different fields,
statuses and free text. Awaiting matches every subtype. Apply status-independent
global counts and each card's exact conditions from the dashboard specification.
Implement the specified sortable fields, severity order, missing SLA/schedule last
in both directions, and call-number-descending tie-break *before* pagination.
Keep unspecified free-text matching, SLA/at-risk and Billable calculations explicitly
mock-only; never present them as future backend rules.

### 3. Widgets

**Reuse existing widgets:** `LibButton`, `LibIcon`, `LibTextInput`,
`LibFormField`/`LibFormFieldControl` where appropriate, and `LibTableModule`.
Add only needed named icons to the existing icon library. Use native buttons,
checkboxes and inputs rather than recreating their behavior.

**Approved portable widgets:** the user approved the following three for
`src/lib`. Each has its own barrel, separate component files, documented public
API and CSS custom properties with usable defaults. Do not depend on SolarSys
tokens, global classes, application models or Service Calls behavior. Map
application tokens in `styles/_widgets.scss`.

| Widget | Public contract and behavior |
|---|---|
| Anchored popup | Accept an anchor and open state; project popup content and actions. Position and reposition within the viewport, including when a filter bar wraps or scrolls. Support outside dismissal, Escape and focus restoration; report dismissal to the owner, which decides whether to discard its draft. Use an appropriate accessible overlay primitive; do not make every popup modal or assign an inappropriate menu/listbox role to form content. |
| Checkbox selection list | Accept stable option IDs, labels and optional distinguishing context, selected IDs, and whether search is enabled; expose selection changes without applying a dashboard filter. Use native checkboxes and an accessible search input when enabled. Search the supplied complete option list by trimmed, case-insensitive literal substring over label/context; retain and make selected options removable across searches. Short lists omit search. Do not fetch options or depend on dashboard state. |
| Filter chip | Accept the field label, precomputed summary and active/open state; expose separate open and clear actions. Render clear as a separate accessible button that does not trigger open; allow the consumer to place it at the physical left for RTL. The consumer, not the widget, computes dashboard-specific summaries and owns applied values. |

Use the approved widgets in dashboard-specific popup hosts and filter content.
Date/text popup content and status displays remain feature components. If another
portable widget or extraction is proposed during implementation, obtain approval
separately. Follow the table-integration instructions when addressing its keyboard
and virtual-scroll accessibility; preserve its portability and existing behavior.

### 4. Screen-part components

These are application/feature components, not pages. Give each a single job;
use signal inputs/outputs and typed view models. Keep domain transformations in
stores or pure helpers rather than templates.

| Component | Responsibility and interface |
|---|---|
| Shell header | Render the brand, user menu and the one available Service Calls navigation item. The user-menu action calls the existing sign-out flow with pending/error feedback. No quick access. |
| Initialization panel | Display loading or a client-owned Hebrew error with Retry while retaining the shell header. Do not expose a partial snapshot. |
| Dashboard toolbar | Show the Service Calls title. CSV export and creation-dialog implementation are out of scope; do not display controls that appear to work but cannot. |
| Summary cards | Receive the five global counts and emit the selected preset. Cards are actions, never selected state; their count is independent of dashboard filters. |
| Status controls | Render All plus the five statuses as an accessible multi-select toggle group, not single-select ARIA tabs. Emit updated status selection; the store handles All and last-selection behavior. |
| Filter bar | Render the ten approved filter-chip widgets in the fixed specification order, wrapping without reordering. Supply their applied summaries and physical-left clear position. Keep Clear all visible and preserve sort. |
| Filter popup host | Anchor one popup to its chip; initialize a draft from the applied value on open. Apply commits the draft; Clear immediately clears only that field; Escape, outside click or dismissal discards the draft and restores focus. Invalid dates cannot be applied. |
| Selection-list popup content | Adapt dashboard options and the popup draft to the approved checkbox selection-list widget. Enable search only for site, customer and technician; supply context to distinguish duplicate names. The popup host alone commits or discards the draft. |
| Scheduled-date popup content | Today, Last 7 days, Last 30 days and inclusive open/closed From/To ranges. A preset replaces a range; editing a date clears the preset. Validate ordering and apply the local-calendar and DST conversion policy above. |
| Free-text popup content | One text input with Apply/Clear through the popup host. Commit text to the API query; do not locally match dashboard rows. |
| Dashboard grid | Adapt store rows to the existing table's nine columns and stable IDs. Bind external sorting to store query changes; handle loading, no matches, no calls, initial failure, footer, Load more and append Retry. Preserve rows on append failure. |

Use pure feature helpers for the exact 30-character chip-summary algorithm,
Hebrew-locale option sorting with stable-ID tie-breaks, labels/directionality,
date formatting and table-column mapping. Site, customer and region options come
from the complete site snapshot; technicians are similarly sorted; call types
retain configured order. Table header and row interaction must be keyboard
accessible with visible focus, including virtualized rows. Do not rely on
`selectedChange` alone for row activation, or on client-side table sorting.

For SLA cells, derive remaining/overdue time from the server-provided target
timestamp and a shared client clock. Update the displayed time every minute
while the dashboard is open, with one clock for the grid and proper cleanup;
do not issue API requests, change filters or recalculate server-provided counts
or at-risk flags on a clock tick. Render No SLA for a missing target and use the
server-provided at-risk flag as specified.

Creation and call-detail dialogs are not implemented in this milestone. Until
their later integration, omit the unavailable New action and call/row activation;
the no-calls state must not offer a nonfunctional creation action. Restore those
specified interactions when the real dialogs exist. This is a temporary milestone
boundary, not a change to the final specifications.

### 5. Page components and routing

| Page/host | Responsibility |
|---|---|
| Existing root `App` | Remains the bootstrap/auth-routing host. Adjust the current root stripe placement so the shell has one stripe and login retains its own specified stripe. |
| Authenticated shell page | Activate after authentication without waiting for reference loads. Show the shell header and initialization panel while loading or retrying; retain the requested inner destination and start inner navigation only when the shared snapshot is complete. Host the module outlet after initialization. |
| Service Calls dashboard page | Lazy-load as the module's home, compose toolbar, cards, status controls, filters and grid, and connect them to the singleton dashboard and reference stores. Component recreation must not reset query state; scroll position is not persisted. |
| Existing login/auth-error/not-found pages | Preserve existing auth-aware matching and error handling; do not build a second login or authentication system. Keep unauthorized users out of protected content and preserve intended destinations across login/expiry. |

Keep the authenticated shell outside the lazy Service Calls feature. Coordinate
navigation so a pending inner destination does not block the shell's activation;
do not use a resolver that blocks the shell. Preserve deep-link intent across
loading, Retry and sign-in. The final dialog URL/history shape remains a later
decision; do not invent working dialog routes or show fake modal actions.

### 6. Stores

Follow `signal-store.instructions.md`: store folder, slice, store, nontrivial pure
updaters and computed/view-model helpers when needed; `withDevtools` and named
`updateState` transitions as required by current rules. Expose only necessary
state and methods. Never put sensitive data in transition labels.

| Store | State, reads and actions |
|---|---|
| Existing `AuthStore` | Continue owning authenticated identity and sign-in/out. Do not duplicate its session in another store. |
| Reference-data store, application singleton | Resource loads sites and configuration for the current identity; publish an immutable snapshot only after both succeed. Expose loading/error/ready, Retry and derived lookups/options. On auth change cancel/invalidate the old read and clear the snapshot before loading another identity. |
| Dashboard store, application singleton | Own applied filters, sort, loaded rows, matching total, continuation, global counts and separate first-page/append/count states. Expose methods to toggle statuses, apply/clear one filter, clear all, apply presets, sort, Retry, Load more, reset for session and refresh after a future confirmed local mutation. |

The dashboard's first-page resource maps the current applied query and session
generation to an API request. A new query aborts the previous request, resets the
grid to the top and, on success, atomically replaces rows/total/continuation.
Retain filters and sort on failures; present Retry rather than an empty success.
Use generation checks even when cancellation is supported. A separate Load more
operation captures the current query, generation and continuation; prevent
duplicates, append only if still current, and retain prior rows and continuation
on failure. Global count loading is independent of filters and must not rerun
just because a filter changes. Do not poll.

Defaults: no status/field/text filters and opening timestamp descending. Each
summary preset first clears filters, then applies only its visible conditions
from the dashboard specification, without changing sort. Popup drafts stay local
to popup components; they are not dashboard-store state until committed.
Clear all retains sort. A successful future create/edit/transition calls the
store's refresh method; merely opening or closing a future dialog does not.

### 7. Services and pure tools

| Service/tool | Responsibility |
|---|---|
| Existing API provider and `MockApiService` | Keep `provideApi()`/`API_SERVICE` as the replaceable boundary. Implement the operations and dataset behavior above; no backend endpoints or Firebase collection design. |
| Existing `AuthRoutingCoordinator` | Retain session-aware routing, sign-out behavior and intended target handling. Extend only as necessary to cooperate with shared initialization, without duplicating authentication. |
| Authenticated initialization/navigation coordinator | Start the reference store on authenticated identity, clear user-specific state on logout/identity change, and coordinate shell-first then inner navigation. It may extend the existing coordinator instead of adding a second service if that keeps one clear owner. Cancel or invalidate work on session changes, including while Retry is pending. |
| Mock delay | Extend the existing shared delay with abort handling; preserve its existing latency behavior for other mock operations. |
| Pure query/presentation helpers | Build API query/date boundaries, preset filters, option lists, chip summaries, table column mappings and Hebrew display values. Separate these from Angular services unless injection or a lifetime is actually required. |

Do not create a dashboard data service that duplicates the API or a second
session service that competes with `AuthStore`. Keep all displayed errors
client-owned and retryable where appropriate.

### Implementation gates and checks

- **Approval:** the anchored popup, checkbox selection list and filter chip are
  approved. Obtain the user's separate approval before creating or extracting
  any other portable widget.
- **Deferred:** dialog routes and quick access remain future decisions, not
  blockers to building the non-dialog dashboard.
- **Reference/session:** verify atomic failure and Retry, restored sessions,
  sign-out during loading, identity changes, preserved deep links and ignored
  stale completions.
- **Mock/query:** exercise each filter and preset against the full dataset,
  multi-field combinations, all sortable columns, null-last and tie-breaks,
  cancellation, rapid query changes, 1,000-row paging, append failure and Retry.
- **UI:** verify short/long list selection across searches, draft dismissal,
  date validation, exact chip-summary boundaries, wrapped order, distinct empty
  and error states, SLA clock updates without network traffic, desktop widths,
  keyboard/focus behavior and AXE/WCAG AA.
- **Validation constraints:** use existing tests, build and suitable focused
  checks; do not create any `.spec.ts` files or component tests.
