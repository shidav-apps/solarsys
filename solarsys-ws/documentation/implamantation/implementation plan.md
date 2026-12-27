# Angular implementation plan

> Historical draft: client-side mock guidance below is superseded by
> [Step 02](./02-backend-mock-api-plan.md), which moves the mock to Functions.

Status: **discussion draft**. This plan covers the Angular application described by
[Application Overview](./00%20Application%20Overview.md),
[Service Call Dashboard](./01%20Service%20Call%20Dashboard.md),
[Service Call Dialogs](./02%20Service%20Call%20Dialogs.md), and
[Quick Access](./03%20Quick%20Access.md). Those specifications and the UI screens
in `final-design` remain authoritative. Purple annotation boards are documentation,
not application UI. The 1600 × 1000 mockups are compositions, not fixed canvases.

The first implementation uses a global API service backed by mock data; a real
backend comes later. The server contract is not yet defined. Client API types below
describe application capabilities and data, not endpoint URLs, wire formats, or
backend design. Items in **Decisions to resolve** must not be silently invented
during implementation. No application code is changed by this plan.

## 1. Starting point and boundaries

- The workspace contains one Angular 22 application, `projects/main-app`. It already
  has Firebase providers, an NgRx `AuthStore`, authentication-aware routing, a login
  Signal Form, global palette and design tokens, and placeholder home and not-found
  screens. Preserve and extend these rather than introducing a second auth system.
- `@ngrx/signals` is already installed. Use signal stores for shared or substantial
  feature state; use component signals and `computed` for small, local UI state.
  Add NgRx Toolkit for mutation handling and store DevTools as described below;
  avoid introducing another state-management library or a general event bus.
- A ready-made table will be supplied later. It handles sorting, scrolling and
  selection, supports object tracking and templates, and accepts reactive input
  data; it does **not** filter. Its exact API and location are not assumed. The
  dashboard/API own filtering and paging; section 7 explains the sorting boundary.
- Implement one global service exposing the application's typed data APIs, initially
  backed by an in-memory mock implementation with mock data. The application should
  be usable against the mock; this is not merely a set of test fakes. Do not implement
  the backend or invent Firebase collections, a Firestore schema or endpoints.
  Existing Firebase Auth remains in use.
- Hebrew RTL and desktop widths from 1280 px upward are the target. No mobile
  layout or unavailable module navigation is included.

## 2. Application architecture

### Route and component hierarchy

Use the existing auth-aware `canMatch` and routing coordinator as the starting point.
Add an authenticated application shell route **outside** the Service Calls feature,
with the feature loaded lazily into the shell's module outlet. The shell can host
other modules in the future but displays only Service Calls in this release. One
proposed URL shape, subject to the remaining deep-link details below:

```text
/                                   authenticated entry -> /service-calls
/service-calls                      shell + dashboard
/service-calls/new                  dashboard + create wizard
/service-calls/:callId              dashboard + call dialog
```

The dashboard is the persistent parent of the dialog child outlet: the routed
dialog renders as an overlay floating above the dashboard, and changing the child
route must not recreate the dashboard. The authenticated shell owns its header and
module outlet independently of Service Calls; the root `App` stays the
bootstrap/auth-routing host. Login and auth-error
routes retain the existing restored-session behavior. Preserve the requested URL
across unauthenticated sign-in and unexpected expiry; explicit sign-out returns to
the entry route as today. Avoid moving the authenticated catch-all ahead of feature
routes. Invalid/unauthorized call links get a client-owned error and Close, without
leaking server details.

The child route expresses whether a dialog is open, not filters or sort. Open an
in-app dialog with a history entry; Back closes it before leaving the dashboard.
For a direct link or reloaded dialog, Close navigates to the dashboard with
replacement instead of assuming a previous dashboard history entry exists. Track
whether an entry was created by this application; do not blindly call `history.back()`
from a deep link. Opening a created call or its linked follow-up replaces the current
dialog entry, so Back still closes the modal rather than traversing modal internals.
Use a child-route deactivation guard and the shared confirmation dialog for dirty
wizard/edit state, including browser Back. A canceled confirmation keeps the current
route, values, and focus. Authentication loss must not leave protected content visible
or imply that unsaved work was saved; clear drafts and transition to login even if
an ordinary navigation would have prompted.

### Dependency direction and proposed organization

The shell and feature stores call one application-wide, root-provided API service
through a typed client contract; components do not depend on transport DTOs or
access mock data directly. Bind the contract to a mock implementation initially.
The future real implementation can replace that binding and map transport data and
errors without rewriting the UI or stores. Use an Angular injection token only if
needed for this replaceable contract; do not introduce separate repositories,
adapters or a generic API framework before there is a concrete need.

```text
app/
  auth/                         existing auth store, guards and coordinator
  login/                        existing login, aligned to final spec
  shell/                        root host; authenticated shell and quick access
  core/                         global API contract/mock, reference snapshot, session
  shared/
    ui/                         reusable, presentation-only widgets
    formatting/                 date/time, labels and directionality helpers
  service-calls/                lazy feature routes
    dashboard/                  query store, filters, cards and table adapter
    create/                     wizard and local draft
    call-dialog/                details, lifecycle, photos and activity
    domain/                     types, filter/transition rules, display helpers
```

Names and exact file placement can be adjusted to existing conventions when the
table and API arrive. Every component has separate `.ts`, `.html`, and `.scss`
files. Use signal inputs/outputs and `model()` for actual two-way component
contracts, `@if`/`@for`/`@switch`, explicit template imports, `inject()`, and no
explicit `standalone` or `OnPush` settings. Put host bindings in `host`.

### State ownership and lifetime

| Owner | Scope | State and responsibilities |
|---|---|---|
| Existing `AuthStore` | Root | Firebase session and sign-in/out. |
| Global API service | Root | Typed application data operations; initially one shared in-memory mock dataset and implementation. |
| Reference-data store | Root, keyed to authenticated identity | All-or-nothing site and configured-reference snapshot, loading/error/retry; derived lookup maps and sorted filter options. |
| Dashboard store | Application singleton | Applied filters, sort, loaded rows, matching total, cursor/more state, summary counts, query generations and explicit loading/errors. Survives dashboard and dialog recreation within the same authenticated SPA instance. |
| Quick-access store | Shell | Input, debounced request, grouped result state, active keyboard item, retry; never changes dashboard until an action is chosen. |
| Wizard store | Wizard route/dialog | Step, selected site, Signal Form draft, baseline/dirty status, submission and discard state. Destroy on close. |
| Call-dialog store | Call route/dialog | Fresh loaded call, active tab, edit baseline/draft and save/transition state. Destroy or reset when call ID changes. |
| Photo/activity state | Call dialog or tab owner | Per-file progress/retry and server-ordered gallery; activity cursor, entries and retry. Keep uploads alive while the dialog is open even if the user switches tabs. |

On sign-out, session expiry, or a change of authenticated user, cancel or invalidate
in-flight work, clear snapshots, dashboard state, drafts, image object URLs and
user-specific cached data. A later sign-in, even in the same SPA, initializes anew;
never expose the prior user's state. Within one authenticated session, opening and
closing dialogs leaves applied dashboard state and loaded rows intact. A full browser
refresh starts with the documented default query, not stored filters.

### Async reads and mutations

- Use Angular `resource` for a single reactive, replaceable read where it simplifies
  loading/error/retry and its lifecycle is appropriate: for example a call detail
  keyed by call ID. A promise-backed mock API can use `resource`; use `httpResource`
  only if a future real implementation actually uses `HttpClient`. Do not add HTTP
  just to use `httpResource`. Guard reads with `hasValue()` and handle `error()` explicitly.
- Where a loader accepts `AbortSignal`, propagate it. Cancellation is not enough:
  use query/session generations for APIs that cannot cancel, so late results cannot
  commit after a newer query or identity change.
- Use NgRx Toolkit's `withMutations` and `rxMutation` for suitable store-owned
  writes, including create, details save, lifecycle transitions, caption save and
  deletion. The mutation invokes the global API service, not mock data or an
  endpoint directly. Adapt a Promise-returning service method to an Observable
  lazily, so the write starts only when invoked. Use `httpMutation` only if a
  future API arrangement actually calls for its `HttpClient` request interface;
  do not couple the mock or stores to HTTP merely to use it.
- Choose concurrency deliberately: the toolkit's default is `concatOp`, which
  queues calls and is not duplicate-submit protection. Disable repeated create,
  save, transition and delete actions while pending; use `exhaustOp` where suitable
  and handle a skipped invocation explicitly, never as success. Serialize caption
  edits without losing a newer draft or allowing an older result to overwrite it.
  Do not assume canceling an Observable reverses a write already accepted by the API.
- Use mutation pending/error/result signals for action UI and explicitly handle
  each invocation's result. Retryable errors retain the draft and remain retryable
  with unchanged values; refresh the dashboard or navigate only for a confirmed
  success. For Signal Forms, await the mutation in `submission.action` so the
  form's `submitting()` covers the entire request, and map validation errors to
  field state while keeping transient errors retryable.
- A single resource or aggregate mutation status does not model append pagination
  or independent per-file upload progress. Use explicit store methods and request
  state for dashboard/activity paging and export. Manage uploads and retries per
  file, with concurrent uploads independently observable; use toolkit mutations
  only if they preserve that behavior. Never run a write as a reactive resource
  loader; prevent duplicate submissions and surface errors explicitly.
- Do not add dashboard polling, subscriptions to live data, or silent refreshes.
  Refresh only on the documented initial/query/Retry/Load more paths and after a
  successful local create, details save or status transition.

### Signal Store DevTools

- For Angular/NgRx 22, the toolkit package is `@ngrx-toolkit/core`, the successor
  to `@angular-architects/ngrx-toolkit`. Add it as an application dependency during
  implementation after verifying the then-current 22-compatible peer dependencies;
  no dependency is installed as part of this planning document.
- Add `withDevtools` with stable, descriptive names to the metadata,
  dashboard, quick-access, wizard, call-dialog and photo/activity signal stores
  where they exist. Their scope and lifetime do not change. Use `updateState` for
  useful named transitions where it improves debugging; do not rewrite ordinary
  state updates merely to label everything.
- Inspect the stores with the **Redux DevTools browser extension** in Chrome and
  its NgRx Signal Store connection. This is separate from Angular DevTools.
  Verify local feature-store instances and destroyed dialogs appear/disappear as
  expected. Do not rely on DevTools for application correctness.
- DevTools are for local development with mock data. Configure a production
  `withDevtoolsStub` using the existing Angular environment file replacements;
  verify the production bundle does not enable the extension. The deployed dev
  environment uses real Firebase services, so do not automatically expose its data
  to a browser extension; enable there only by an explicit, reviewed debug choice.
- Never send credentials, Firebase user objects/tokens, contact details, call
  descriptions, photos, or other sensitive data to DevTools. Do not instrument
  `AuthStore`; keep login credentials out of stores. Use the toolkit's `withMapper`
  or equivalent to expose safe state summaries and operation status, not sensitive
  payloads, and review named action payloads too. Tests must verify redaction and
  that production configuration does not connect to DevTools.

### Authentication and initialization

1. Keep the existing Firebase Auth store and coordinator. Align the existing login
   with the spec: required email/password, pending protection, retain email and
   clear password on invalid credentials, distinguish retryable service failures
   from credential errors, and never expose Firebase error text. Test the existing
   form's behavior rather than assuming it already meets every requirement.
2. After an authenticated identity is established, start fetching the complete
   accessible sites and configured call types, diagnosis mapping, customer reports,
   quick choices, Awaiting subtypes and technicians. Fetch in parallel when supported;
   publish a single immutable snapshot only after *all* required requests succeed.
3. Keep the authenticated header and sign-out available during initialization.
   Disable navigation and quick access, and replace module content with a centered
   loading panel or client-owned Hebrew error with Retry. A retry may refetch all
   inputs; do not expose partial successes. Ignore a completion from a previous user
   or initialization attempt. Once complete, reuse the snapshot for the entire
   authenticated SPA instance.

## 3. Reusable UI, views and composition

Build shared UI only where there are actual repeated contracts. Domain-specific
views live in the feature even when reused by multiple workflows.

| Component/view | Reuse and API boundaries |
|---|---|
| Button, icon button, badge/status/SLA indicator, field shell | Consistent variants, pending/disabled/focus and accessible names. Keep domain status-to-label mapping outside generic widgets. |
| Dialog frame and confirmation dialog | Project header, scrollable content and footer into stable slots; support nested dialogs, focus trap/restoration, Escape and backdrop policy. One confirmation primitive serves discard, return to Awaiting and photo deletion, with explicit content/actions. |
| Anchored popup | Position against trigger, close on Escape/outside interaction, restore focus and constrain to viewport; project content and actions. Use for filter popups and menus, without treating every popup as a modal. |
| Async state panel | Typed loading, empty and error variants with projected message/action; never turn an error into an empty state. Reuse for initialization, grid, search and call loading where layout fits. |
| Selectable/searchable option list | Native checkboxes for multi-select; explicit option IDs, labels and context. Short and long filter lists share selection rendering, while search and applied/draft state stay with the feature. |
| Filter chip and filter-popup frame | Shared trigger, fixed physical-left remove button, projected popup body/footer. Separate short-list, searchable list, date and text content; popup draft commits only on Apply. |
| Site/contact context view | Read-only site and contact presentation reused in wizard and call details, including the server-provided Needs updating badge. Configurable sections through typed inputs, not duplicated markup. |
| Shared call-fields view | Same field layout and labels in wizard and details when their fields overlap; pass a typed Signal Form subtree and explicit editability/configuration. State-specific scheduling/execution sections stay separate. Read-only and edit modes preserve positions. |
| Lifecycle stepper, status/priority/SLA displays | Reused across call views and grid where appropriate; labels and semantic state are inputs, not internal workflow logic. Stepper fills available width with equal stages. |
| Activity entry/list | Same entry presentation for compact recent activity and full paginated Activity view. Container controls scope and loading. |
| Gallery/photo modal | Thumbnail presentation and photo metadata shared between editable and terminal calls; operation controls gated by lifecycle state. |

Use content projection for fixed structural slots and `TemplateRef`/`ngTemplateOutlet`
only where a parent must supply repeated context, such as the supplied table's cell
templates. Use its object tracking and a typed context with stable identity.
Avoid a schema-driven universal form or duplicating a complete call view per
lifecycle state. Build custom Signal Form controls only when native controls do not
meet the interaction; implement the current Signal Forms custom-control contract,
including disabled, touched, focus and accessible name/error behavior.

For overlays, first evaluate the existing platform and table dependencies for an
accessible dialog/overlay primitive; the workspace currently does not declare CDK.
Do not add a dependency merely by assumption. If the chosen primitive needs a new
dependency, document the choice and version at implementation time. The primitive
must handle stacking, clipping/scroll containers, focus trapping, nested confirmation,
restoration, and keyboard access. A filter popup must remain anchored when the bar
wraps or scrolls.

## 4. Signal Forms and validation

Follow the repository Signal Forms instructions and current Angular 22 guides:
`form()` over writable model signals, schema validation and `FormField`; use
`FormRoot` with `submission.action` for normal forms. `submitting()` controls pending
UI and duplicate requests. Display errors from touched/invalid field state; use
`onInvalid` to focus the first invalid control. Field-specific server validation
errors target the relevant field tree; retryable connectivity failures stay in
explicit action state so unchanged values can be retried. Never display raw errors.

- Use implicit wrapping labels and accessible descriptions without IDs or `for`
  attributes on forms, consistent with the existing form instructions. Validate
  the resulting accessible name/error announcement with actual assistive technology;
  IDs outside forms may be used where ARIA patterns require relationships.
- Wizard: keep site and details in a local draft across Back/Next. Default priority
  Medium and next status Scheduling. Require type, valid diagnosis for that type,
  nonblank description and next status. Customer report is optional. When type
  changes, clear a diagnosis no longer in its configured list. Scheduling fields
  are neither collected nor required on creation.
- Call details: create a fresh form model from the latest loaded server call on
  entering Edit; save all editable fields in one request. A baseline comparison
  determines unsaved changes; do not rely solely on touched state. Cancel restores
  baseline immediately. Save failure retains the draft and allows retry. Use
  conditional schema/disabled state matching the lifecycle matrix below.
- Filter popups have separate draft values initialized from the applied filter
  on open. Apply commits, Clear commits only that field's removal, and dismissal
  discards the popup draft. Date range validation is local before commit.
- Scheduling date and time are editable local inputs; convert to UTC at the
  persistence boundary. Nonexistent/ambiguous local times require a documented
  policy before implementation (section 12).
- Caption is a bounded 500-character edit with blur/Enter persistence, its own
  pending/error/retry state and no duplicate save. Keep an unsuccessful draft.
  Serialize saves or otherwise protect against an older completion overwriting a
  newer caption; coordinate blur and Enter so they cannot submit twice.

## 5. Domain model and global API service

Define readonly domain types with stable IDs for site, customer, region, contact,
technician, call type, diagnosis, report, Awaiting subtype, call, photo and audit
entry. Use a discriminated lifecycle union for Awaiting, Scheduling, Handled,
Closed and Reopened; Awaiting subtype is configuration, never a hard-coded union.
Priority is the fixed ordered four-value union. Keep row summaries, full call
details and mutation inputs distinct; a row is never used as the editable call.

The global API service must expose at least:

1. Complete accessible site/contact snapshot and ordered reference configuration,
   including quick-choice markers and valid type-to-diagnosis mappings.
2. Global status and summary-card counts independent of dashboard filters; a way
   to distinguish no calls exist from an empty matching query.
3. Filtered/sorted call batches up to 1,000, matching total and a continuation
   mechanism; stable tie-breaks and null-last sorting as specified. Query
   parameters represent every visible filter including SLA past/at-risk and local
   scheduled-day boundaries. No hidden preset flags.
4. Fresh complete call reads and atomic create, full details save, and legal
   transitions. Reopen is one atomic operation returning/identifying the
   original and linked follow-up, including independent photo copies and newly
   computed SLA/Billable. Last successful write wins; no version-conflict UI.
5. Search with grouped call/site/contact matches, counts or continuation to support
   Show all, and the specified phone matching; it must support the current query
   being superseded. Do not assume its matching is the same as dashboard free text.
6. API-ordered photo metadata, upload with per-file progress, caption update,
   deletion and activity entries; batched newest-first audit history.
7. An export path covering *all* matches in current order, not just loaded rows.
   The mock returns the complete matching data for client serialization initially.
   Decide later whether the real backend returns data or produces the file. The
   final file must meet all formatting and formula-neutralization requirements
   in section 7.

### Initial mock implementation

- Implement the API service as a root-provided mock backed by one shared,
  coherent in-memory dataset. Seed representative sites, contacts, reference data,
  calls across all lifecycle states, photos and activity. Include duplicate labels,
  mixed Hebrew/Latin values and enough varied records to exercise the UI; tests may
  generate larger datasets to verify 1,000-row paging and export.
- Keep API methods asynchronous and return independent typed snapshots, not mutable
  references to the backing dataset. Implement filtering, sorting over the **entire**
  mock dataset before pagination, counts, quick search, creation, edits, transitions,
  linked follow-ups, photo changes and activity updates so changes made in one view
  are reflected on subsequent reads in the others. Simulate progress and failure
  paths deterministically in tests; do not rely on random delays or errors.
- Calculate mock SLA, Billable and dashboard free-text matching using clearly
  identified mock-only rules where the specifications do not define server rules.
  Do not present those rules as the eventual backend contract. The mock enforces the
  documented lifecycle and models atomic reopen and independent photo copies.
- Mock changes persist in memory for the lifetime of the running SPA, not across a
  browser refresh. Do not add browser storage or a mock server. Clear authenticated
  client snapshots/drafts on sign-out or identity change as above; do not confuse
  that cleanup with deleting the shared mock dataset.
- Expose explicit mock failure controls or substitute a test implementation for
  tests of errors, retries and races; normal mock behavior should be predictable.
  Replace the mock with a real service only after the backend integration is agreed.

API errors are logged safely and mapped to stable, context-specific Hebrew
messages with explicit recovery. Treat authorization and authentication separately.
User-visible text never includes raw response bodies, codes, exceptions or stacks.
Client-side validation supplements, not replaces, server validation and authorization.

## 6. Shell and quick access

- Render brand stripe once at the top of the authenticated shell; the login stripe
  belongs on its card, not additionally at root. Reconcile this with the existing
  root stripe. Keep logo LTR, nav limited to the available module, and a user menu
  with sign-out. Use existing static assets and `NgOptimizedImage`.
- Quick access owns its input and dropdown, not dashboard filters. Debounce 300 ms;
  new input invalidates older results immediately, displays loading for the new
  query, and prevents out-of-order results from appearing. Implement explicit
  error/Retry and no-results states. Highlight literal matches safely as text, never
  inject user input as HTML. Phone matching ignores spaces, hyphens and parentheses.
- Display at most five results per group, with Show all when there are more. Render
  calls, sites, contacts and actions in visible order; contact/site combinations are
  separate results. Keyboard Up/Down moves through selectable visible results and
  actions, Enter selects, and Escape closes and returns focus to the input. Use an
  accessible combobox/listbox or an appropriate composite pattern that also supports
  action controls; validate semantics with keyboard and screen readers.
- Call result opens a fresh call dialog. Site/contact selection applies an exact
  site filter; a site's Create action opens the wizard with that site selected.
  Filter-by-text clears all filters/statuses, applies the text chip and retains sort.
  Typing alone never updates the dashboard. The site-filter interaction with other
  applied filters is a proposed default in section 12, not an invented spec rule.

## 7. Dashboard

### Query model and filter behavior

- Default: All statuses, no text/field filters, opening timestamp descending.
  Represent All as an empty status set, never as an additional selected status.
  Other statuses toggle independently; removing the last returns to All.
- Within each field values are OR; across fields, text and statuses they are AND.
  Updating one control preserves the others. Clear all clears filters but not sort.
  Presets clear existing filters/text/status, then write their conditions to visible
  controls, preserving sort. Cards are actions, never selected toggles.
- Presets: Active = Awaiting/Scheduling/Handled; SLA = Awaiting/Scheduling plus
  past target OR at risk; Unassigned = Awaiting/Scheduling plus Unassigned;
  Scheduled today = Scheduling plus Today; Handled awaiting closure = Handled.
  All counts and status-tab counts are global, not derived from loaded rows or
  the current filter. Obtain them from the global API alongside dashboard requests,
  and refresh after local mutations without background polling.
- Fixed filter order: Priority, SLA, Site, Region, Customer, Call type, Technician,
  Billable, Scheduled date, Free text. Use flex wrapping in DOM/keyboard order;
  do not hide controls or move Clear all. Build Site/Customer/Region options from
  the complete site snapshot by stable ID; sort these and technicians with Hebrew
  locale comparison and ID tie-break, while preserving configured call-type order.
- Long-list search is a trimmed case-insensitive *literal substring* over each
  option label/context, not grid rows; retain selected options across searches and
  show enough context for duplicate names. Short-list options have no search.
- Summary algorithm gets a 30-character display budget excluding field label/remove:
  one long value truncates with ellipsis; multiple show complete names that fit plus
  `+N` within the budget. The full selection remains in the popup. Keep remove at
  the physical left even in mixed-direction text; removal never opens the popup.
- Date presets and open/closed ranges are inclusive local calendar dates. Today,
  Last 7 days and Last 30 days are computed in the browser's current timezone;
  convert the beginning and end boundaries consistently with the agreed server
  contract, taking DST and endpoint inclusivity into account. Editing a boundary
  clears the preset; applying a preset replaces the custom range.

### Loading, sorting and table integration

1. On applied filter/sort change, increment a query generation, invalidate any
   previous first-page and Load more responses, start a fresh first batch and
   scroll to top. Keep controls and headers visible during loading/error.
2. On successful first batch, replace rows, total and continuation together.
   Load more appends only the next page for the *same* query/generation. A failed
   append preserves loaded rows and cursor and exposes Retry. Reject duplicate
   Load more requests. Footer shows loaded X of matching Y.
3. Sort only on Call/opened timestamp, priority, SLA target, status, site, call
   type and scheduled timestamp. An active header reverses direction; type/diagnosis
   sorts only by type. The API orders the complete matching dataset before paging,
   with null-last in both directions, severity order and call-number-descending
   tie-break. Sort never alters filters.
4. Feed the table reactive rows from the dashboard store, track calls by stable ID,
   and use its object/cell templates for the nine columns. Use the table's built-in
   sorting, scrolling and selection capabilities as appropriate; it does not filter.
   Connect its sort interaction to the dashboard's active sort and a new API query.
   The mock/API must sort **all** matches before returning a page: sorting only the
   loaded rows cannot satisfy the spec. When the table API is available, determine
   how its sorting is coordinated with API-ordered pages, including comparator,
   active direction and tie-break, without allowing a local re-sort to contradict
   global order. Do not assume it has a particular remote-sort mode. Row activation
   opens a call; do not show selection checkboxes or bulk actions. Do not automatically
   load more on virtual-scroll events; the Load more button remains explicit.
5. Call-number and row activation must be keyboard accessible, with visible row
   focus/hover; prevent double activation when a nested call link is clicked.
   Verify virtual scrolling does not lose keyboard focus or break the accessibility
   tree. Integrate with the actual table only when its API is available.
6. Distinguish no matching calls (Clear all), no calls exist (New service call),
   initial load failure (Retry) and append failure (retain rows, Retry). A successful
   local create/edit/status transition reissues current query from page one and
   resets the grid to top, retaining filters and sort. Closing without such a change
   preserves loaded rows; do not persist component scroll position.

### CSV export

Capture a consistent filter/sort snapshot on Export; request *all* matches and
disable duplicate export until completion. Use exactly the 14 Hebrew headers and
order in the dashboard specification, separate visually combined values, include
Awaiting subtype and `כן`/`לא`, and format times in browser timezone. Preserve call
numbers/site codes as spreadsheet text. Produce comma-delimited CSV with proper
quoting, CRLF and UTF-8 BOM; neutralize spreadsheet formulas in every user-controlled
value, including leading whitespace/control-character variants. Coordinate the
spreadsheet-text encoding and neutralization with the server if it produces CSV,
and verify Excel behavior without changing displayed values unexpectedly. Missing
optional values are empty, not UI placeholders; unassigned technician is `לא שויך`.
Explicitly report errors and release any temporary Blob URL after download.

## 8. Creation and call dialogs

### Wizard

- Search the preloaded site list after 300 ms for a trimmed query of at least two
  characters; shorter/cleared input clears results. One case-insensitive literal
  substring must occur in a single site name, code, address, customer, contact name,
  or phone field. Show all matches sorted Hebrew site name then site code.
- Selecting exactly one result highlights it and displays site/contact context;
  it does not advance. Next requires selection. A quick-access Create action supplies
  the selected site to this same wizard, with the same dirty/discard semantics.
- Step 2 uses the shared configured fields and schema in section 4. Keep values
  on Back; choosing a site or changing details makes the wizard dirty. Closing a
  dirty wizard asks for confirmation; no partial call is saved. Successful create
  triggers dashboard refresh and replaces the wizard with a freshly loaded dialog
  for the created call, even if its status is Scheduling with no schedule yet.

### Call view and lifecycle

Opening any call (including direct link and linked follow-up) fetches fresh details.
Show loading then explicit Retry/Close on failure; never initialize editable fields
from the grid. Start on Details in View mode. Use a full-width equal-stage stepper,
fixed site/contact side column, stable shared field positions, photo count, and
compact recent activity linking to the Activity tab.

| State | Details Edit permissions | View-mode actions |
|---|---|---|
| Awaiting | Regular fields and priority; site/SLA locked. | Scheduling; choose another configured Awaiting subtype. |
| Scheduling | Regular fields, priority, schedule, technician and execution description. | Handled only when schedule date/time, technician and nonblank execution description are valid; return to Awaiting with confirmation and explicit deletion of those scheduling/execution values. |
| Handled | Regular fields, priority and execution description; scheduling fields read-only. | Close; Reopen through one atomic server operation. |
| Closed | Entire call read-only. | None. |
| Reopened | Entire call read-only. | Follow-up link opens the linked Scheduling call in the same modal layer. |

Edit is available only in the first three states and only on Details. While editing,
disable Photos, Activity and transition actions. Save validates the entire tab and
persists staged changes atomically; on success return to View and refresh dashboard.
Cancel discards immediately. Close or Back while actually dirty asks for confirmation;
View or clean Edit closes without it. Save/transition failures retain state and give
action-area Retry; all pending operations prevent duplicate submissions.

### Photos

- One shared collection after creation, at most 10 photos; server order is
  authoritative. Only nonterminal calls expose upload/caption/delete actions.
- Reject an entire selected batch before upload if it exceeds remaining slots;
  report remaining count. Check each original JPG/PNG for decodability, <=25 MB
  and <=50 megapixels before upload. Preserve aspect ratio, never upscale, cap the
  longest edge at 2560 px, encode JPEG at 85% quality and keep PNG lossless.
  Process safely without retaining unnecessary large buffers; revoke object URLs.
- Track each file independently through validation, processing, uploading,
  success or retryable failure. Keep successes if another file fails; count
  in-flight slots as reserved so overlapping selections cannot exceed 10.
  Update gallery from authoritative server order after a successful operation.
  Clarify whether closing during an active upload cancels it in section 12.
- Thumbnail opens a nested photo modal, not an inline pane. Show preview, optional
  caption or No caption, uploader and time. Blur/Enter saves caption immediately;
  failure retains text and offers Retry. Deletion confirmation names the photo;
  success closes the modal, updates the gallery and records activity. Disabling
  duplicate writes and guarding stale responses applies to every operation.

### Activity

Render newest-first entries for this call only, with timestamp, actor/System,
action and relevant before/after values. Include creation, edits, transitions,
scheduling, photos and linked follow-up creation. Load batches explicitly; a
failure preserves earlier entries and offers Retry. Share entry presentation with
recent activity, not the pagination state. Reconcile the current activity view
after local operations without introducing background subscriptions.

## 9. Styling, direction and accessibility

- Keep `_palette.scss` as the palette source, `_tokens.scss` as semantic/component
  CSS custom properties, and `styles.scss` as the only global loader. Component
  SCSS uses `var(--...)`; do not import partials that emit `:root` into components.
  Extend a token when needed instead of copying colors or unrelated values.
- Correct the current `--layout-content-max-width: 1600px` to meet the spec's
  maximum available workspace width of **1920 px**; center above it. Use logical
  properties, grid/flex and `min-width: 0`. Dialog dimensions must fit at 1280 px
  including viewport margins; long dialogs and table content scroll internally.
  Let filter rows grow and push the grid down rather than overlaying it.
- Put global reset, fonts, focus primitives and tokens in global styles; keep
  component geometry and state variants in their own SCSS. Use semantic color
  roles for statuses, priority and errors with text as well as color. Keep borders,
  radii, spacing and shadows consistent with the existing token system.
- Use Hebrew RTL at the document/application level, LTR for logo and appropriate
  isolation (`dir`, `bdi` or `unicode-bidi`) for phone numbers, IDs, dates and
  mixed strings. Explicitly pin the filter remove button to the physical left.
- Use semantic headings, buttons, tables, tabs and form labels. The status controls
  are multi-select filters, not a single-select ARIA tablist; implement an accessible
  toggle-group pattern. Call Details/Photos/Activity are actual single-select tabs.
  Maintain visible focus, correct tab order, accessible names and error announcements,
  modal trap and focus restoration, and keyboard access to all actions.
- Verify WCAG AA contrast in actual contexts, run AXE and manual keyboard/screen
  reader checks, respect reduced motion, and do not rely on color or hover alone.
  Compare visual states at 1280, 1600 and 1920 px plus a wider centered viewport,
  and at short desktop heights. Do not scale the UI as an image.

## 10. Delivery sequence and verification

Each milestone is reviewable and runs against the global mock API service with
coherent mock data; tests can also substitute deterministic controlled behavior.
Mock data must not be presented as production data. The real backend is a later
discussion, not a prerequisite for implementing the application. The supplied table
is a later integration prerequisite, not a reason to guess its API.

1. **Contract and foundation:** add the compatible NgRx Toolkit dependency and
   configure safe local-only store DevTools. Define the typed global API contract and
   implement the shared in-memory mock service and fixtures. Align login/auth/session cleanup.
   Add the separate authenticated shell, lazy routes and atomic reference initialization.
   Verify identity changes, retries, deep-link restoration and no partial snapshot.
2. **Shared interaction building blocks:** implement only needed buttons, fields,
   state panel, modal/confirmation and anchored popup. Prove nested focus, Escape,
   RTL, loading/error and desktop sizing before reusing them.
3. **Dashboard:** store/query model, counts, presets, status toggles, all filter
   popup types, date logic and export. Integrate supplied table through its adapter
   when available. Verify query replacement, 1,000-row batches, stale response and
   append failure behavior, sorting and visible-only filter representation.
4. **Create and details:** wizard, shared fields/site context, route-backed modal,
   lifecycle action matrix, atomic save/transition and refresh handoff. Verify all
   dirty/clean paths, direct links, Back, deep links, session expiry and last-write
   behavior against the mock service.
5. **Photos and Activity:** client image processing, independent upload operations,
   immediate caption/delete and paginated audit trail. Verify limits, partial failures,
   terminal read-only behavior, nested dialog focus and cleanup.
6. **Quick access and end-to-end hardening:** groups, safe highlights, debounce,
   keyboard and dashboard handoff. Exercise whole workflows and screen states against
   the shared mock API, then visual/accessibility/performance checks.

Use existing tests, the Angular build and other appropriate targeted validation
for nontrivial state transitions and controlled API races. Do not create `.spec.ts`
files or component tests. Add an end-to-end runner only after choosing one; no e2e
target is currently configured. Acceptance coverage must include:

- All five presets and combinations, status toggles, each filter type, the exact
  30-character summary boundary, option order, literal searches, date/DST boundaries,
  out-of-order queries, Load more retry and no-calls versus no-matches.
- Every legal/illegal lifecycle action, configured subtype/type changes, complete
  form validation, wizard and edit dirty guards, duplicate requests, failures,
  fresh call reads, dashboard refresh, Back/direct-link behavior, and mutation
  concurrency/skipped-call handling without false success.
- CSV exact header/order, UTF-8 BOM/CRLF, quoting, Hebrew, timezone, spreadsheet
  text and formula injection cases, including rows beyond the first batch.
- Photo batch limit, each file/size/pixel boundary, resize/format, progress,
  independent retry, caption races, deletion, object-URL cleanup and terminal views;
  activity paging failures and ordering.
- Initialization failure/retry, identity switch and stale responses; quick-access
  300 ms supersession, grouped limits, phone search, focus and handoffs; login
  invalid credentials versus service failure.
- Named store inspection in Chrome Redux DevTools with mock data; sensitive-state
  redaction, no auth credentials or tokens, and disabled production integration.
- Keyboard, focus restoration, AXE and manual assistive-technology checks; visual
  comparison with each applicable screen/state, including wrapping, internal
  scrolling and supported viewport bounds. Check both development and production
  builds and the configured component-style/initial bundle budgets.

## 11. Angular references

- [Signal Forms overview](https://angular.dev/guide/forms/signals/overview),
  [validation](https://angular.dev/guide/forms/signals/validation),
  [field state](https://angular.dev/guide/forms/signals/field-state-management),
  [submission](https://angular.dev/guide/forms/signals/form-submission) and
  [custom controls](https://angular.dev/guide/forms/signals/custom-controls).
- [Async reactivity with resources](https://angular.dev/guide/signals/resource)
  and [reactive HTTP resources](https://angular.dev/guide/http/http-resource).
  Check version-specific API stability and current guides again when implementing.
- NgRx Toolkit: [extensions and package name](https://ngrx-toolkit.angulararchitects.io/docs/extensions),
  [mutations](https://ngrx-toolkit.angulararchitects.io/docs/mutations), and
  [withDevtools](https://ngrx-toolkit.angulararchitects.io/docs/with-devtools).

## 12. Decisions to resolve together

These are not permission to change specified behavior; they identify details the
specification or current workspace does not settle.

1. **Future backend/API contract:** transport, auth, DTOs, error classification,
   atomic operations, pagination/snapshot consistency, global count refresh and how
   the server reports no calls versus no matches. Confirm the search and export
   capabilities in section 5 before real backend integration; the mock service
   provides the client API in the meantime.
2. **Quick access Show all:** where and how are the remaining results presented,
   and what is their ordering/pagination? What is the minimum query, if any?
   The spec requires the action but does not define its expanded view.
3. **Site/contact quick-access handoff:** proposed default is to replace only the
   Site field and preserve other filters/status/sort, matching ordinary field-filter
   behavior. Confirm whether it should instead clear existing filters.
4. **Deep-link URL and history:** the dialog is a routed overlay over the persistent
   dashboard. Confirm the proposed URL shape and linked-follow-up history details.
   Back closes a dialog before leaving the dashboard; direct links work after sign-in.
5. **Local date/time edge cases:** decide inclusive range wire representation and
   how to handle nonexistent or repeated local times at DST changes. Confirm what
   happens to an already-applied relative date preset when midnight/timezone changes;
   do not introduce an undocumented automatic dashboard refresh.
6. **In-flight operations:** define close/navigation behavior for an active upload,
   caption save, create, save or transition, including retry and uncertain server
   outcome. Never claim a write was canceled or saved without confirmation.
7. **Existing table and overlay:** obtain the table's actual API and accessible
   virtual-scroll behavior, and determine how its sorting coordinates with
   globally ordered API pages. Choose an overlay primitive after evaluating available
   dependencies; do not assume CDK or invent the table interface.
8. **CSV delivery:** choose server-generated file versus complete server data plus
   client serialization, including safe spreadsheet text and formula neutralization.
9. **SLA display clock:** decide how displayed remaining/overdue time updates while
   the page remains open, without polling or silently refreshing dashboard data.
