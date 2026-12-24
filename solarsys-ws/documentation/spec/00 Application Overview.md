# SolarSys Service Calls — Application Overview

This is the entry point to the final application specification. The SVGs show the UI that will be built: Hebrew, right-to-left, on a wide desktop display. Their 1600 × 1000 canvases are reference compositions, not fixed runtime dimensions.

## Application structure

The application has three layers:

1. **Authentication** — login and logout.
2. **Application shell** — the shared top bar, module navigation, quick access, and user menu.
3. **Service Calls module** — the dashboard and the modal workflows used to create, view, and edit calls.

Service Calls is the only module in this release. The shell can accommodate future modules, but it does not display unavailable modules.

## Illustration naming

- `NN-<screen-or-state>.svg` is an exact application UI screen.
- `NN-annotation-<screen>.svg` is a documentation-only layout board. Its purple callouts name screen regions and are not part of the application UI.

## Detailed specifications

| Specification | Covers |
|---|---|
| [01 Service Call Dashboard](./01%20Service%20Call%20Dashboard.md) | Dashboard layout, summary cards, filtering, sorting, loading, export, and list states. |
| [02 Service Call Dialogs](./02%20Service%20Call%20Dialogs.md) | New-call wizard, call fields, lifecycle, editability, transitions, and terminal states. |
| [03 Quick Access](./03%20Quick%20Access.md) | Shell search, grouped results, keyboard behavior, and dashboard handoff. |

## Login

![Annotated login layout](./final-design/00-annotation-login-layout.svg)

![Login](./final-design/00-login-screen.svg)

- Email address and password are required.
- Enter or **Sign in** submits the form.
- While authentication is running, the button shows progress and cannot be submitted again.
- Invalid credentials keep the email address, clear the password, and show an inline error.
- A service failure shows a retryable service error instead of an invalid-credentials message.
- Users who cannot sign in are directed to the system administrator.
- A user without a valid session is returned to login.

![Invalid login](./final-design/00-login-validation.svg)

## Application shell

![Annotated application shell](./final-design/00-annotation-application-shell.svg)

![Application shell and user menu](./final-design/00-application-shell-user-menu.svg)

The shell is present after login and contains:

- The SolarSys logo and four-color brand stripe.
- The active **Service Calls** module.
- **Quick access**, which finds calls, sites, and contacts and offers relevant shortcuts. Customer names participate in matching calls and sites. Detailed behavior is in [03 Quick Access](./03%20Quick%20Access.md).
- The signed-in user menu with **Sign out**.

Signing out ends the session and returns to login. Session expiry never implies that unsaved work was saved.

### Application initialization

After authentication, the application loads the complete site list and the shared configured reference data before entering the dashboard. The shell and dashboard do not become interactive until every required reference-data load has succeeded.

- While initialization is running, a full application loading state is shown.
- If any required load fails, a full application-level, client-owned Hebrew error offers Retry.
- The application never enters a partially enabled dashboard or exposes a partial reference-data snapshot.
- Both states retain the authenticated shell header and replace the module content with one centered loading or error panel.
- Quick access and Service Calls navigation remain unavailable during initialization. The signed-in user menu and Sign out remain available.

## Main flow

```text
Login
  -> Service Calls dashboard
       |-> Quick access -> call, site, contact, or dashboard action
       |-> New service call -> choose site -> call details -> created call
       |-> Select call -> view/edit modal -> legal lifecycle action
       `-> User menu -> sign out -> Login
```

Calls and the creation wizard open in modal dialogs above the dashboard. The dashboard and its client-side state remain in memory while a dialog is open.

- Closing without a saved change returns to the same applied filters, sort, and loaded rows.
- Dashboard scroll position is not part of the persisted application state and is not restored if the dashboard component is recreated.
- Closing with unsaved edits requires confirmation.
- After a successful create, edit, or status transition, the dashboard reruns its current query, loads its first batch, and scrolls to the top while keeping its filters and sort.
- A direct authorized call link opens the dashboard with that call's modal on top. Browser Back closes the modal before leaving the dashboard.

## Visual and interaction rules

- UI language is Hebrew and layout is RTL. The SolarSys logo remains LTR.
- Background is light blue-grey; cards and dialogs are white with blue-grey borders.
- Blue is primary, green is success/handled, amber is scheduling/attention, red is overdue/error, grey is terminal, and magenta is reopened.
- Color is never the only signal; statuses, priorities, and errors always include text.
- All interactive controls have visible keyboard focus.
- Motion is subtle and respects the user's reduced-motion preference. Successful sign-in transitions from the login screen into the authenticated shell when supported.
- User-visible errors use stable, context-specific Hebrew messages and recovery actions owned by the client. Raw server messages, codes, exception text, and stack details are never displayed.
- Identifiers, dates, phone numbers, and mixed Hebrew/Latin values preserve their natural reading direction.
- Persisted timestamps are UTC. The client displays and edits dates and times in the browser's current IANA timezone.
- On-screen dates use `DD/MM/YYYY`; timestamps use `DD/MM/YYYY HH:mm` with a 24-hour clock. Dense dashboard cells may omit the year and use `DD/MM HH:mm`.
- The supported desktop viewport width is 1280 px and above. The shell and page content use the available width up to 1920 px; above that width, the application is centered and does not continue stretching.
- Widths and spacing adapt within that range. The application does not scale the entire UI as one canvas, and it does not switch to a mobile or collapsed-navigation layout.
- Viewports below 1280 px are outside this release's supported layout.
- Dashboard grids and long dialogs scroll internally when their content does not fit the available viewport height.

## Scope

This release includes login/logout, the shared shell, quick access, and the Service Calls module.

All authenticated users have the same Service Calls visibility and capabilities. This release has no role-based permissions or per-user action restrictions.

It does not include billing, email, bulk status changes, customer/site/contact management, or other application modules. Customer, site, region, and contact data are read by the service-call workflows.

These documents are authoritative for user-visible UI and behavior. They identify data and outcomes required from the server, but they do not define endpoint URLs, transport DTOs, pagination tokens, or error payload schemas. The frontend/backend API contract is a separate implementation input.
