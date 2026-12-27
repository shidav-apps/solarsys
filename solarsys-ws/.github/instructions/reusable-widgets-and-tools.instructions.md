---
applyTo: 'projects/main-app/src/**/*.{ts,html,scss}'
description: 'Use existing reusable widgets, styles, and application tools.'
---

# Reusable widgets and tools

Check this inventory before creating UI or shared functionality. Reuse an
existing item when it fits rather than duplicating it. Follow the widget
approval and portability rules in `AGENTS.md`; keep this inventory current
when reusable APIs are added, changed, or removed.

## Portable widgets

Import widgets from their `projects/main-app/src/lib/<widget>` barrel and add
them to the consuming standalone component's `imports`. Widget-owned CSS
properties and usage examples are documented in
[`src/lib/README.md`](../../projects/main-app/src/lib/README.md); the SCSS
files define the complete set of properties and defaults.

| Widget | Use |
|---|---|
| `LibFormField`, `LibFormFieldControl` | `lib-form-field` wraps a Signal Forms control, provides its required `label`, and displays its first touched field error. Import Angular's `FormField` and `LibFormFieldControl`; project the `[formField]` control, optional `[fieldIcon]`, and optional `[fieldSuffix]`. Put form-wide errors outside the field. Follow [Signal Forms rules](signal-forms.instructions.md). |
| `LibTextInput` | Apply `libTextInput` to a native `input` or `textarea`; it can be used independently or as the control inside `LibFormField`. Preserve a visible focus indicator. |
| `LibButton` | Apply `libButton` to a native `button`; `variant` is `primary`, `secondary` (default), or `icon`. Supply an accessible name for icon-only buttons and an appropriate native button type. |
| `LibIcon` | Use `<lib-icon name="...">` for application icons. `IconName` currently includes `email`, `lock`, and `eye`. Icons are decorative; name their interactive parent where needed. Keep logos and illustrations as images. |
| `LibDivider` | Use `lib-divider` for a separator; set `aria-hidden="true"` when it is purely decorative. |
| `LibTableModule` | Use `lib-table` for suitable tabular data, including selection, virtual scrolling, sorting, and column templates. The parent supplies and filters the data. Follow the [table integration rules](lib-table.instructions.md), including its accessibility limitations. |
| `LibAnchoredPopup` | Use an accessible connected overlay for anchored content; the owner applies or discards drafts on dismissal. |
| `LibCheckboxList` | Use for stable-ID checkbox selection, optionally with literal local search. |
| `LibFilterChip` | Use for a filter trigger with a separate clear action; the consumer supplies labels and summaries. |

Widget styles must not depend on SolarSys tokens or global application
classes. Map application tokens to widget properties in
[`styles/_widgets.scss`](../../projects/main-app/src/styles/_widgets.scss);
see the [SCSS rules](scss.instructions.md) for application styling.

## Shared application styles

- [`styles/_typography.scss`](../../projects/main-app/src/styles/_typography.scss):
  use `text-page-title` and `text-error` for their matching text roles.
- [`styles/_decorations.scss`](../../projects/main-app/src/styles/_decorations.scss):
  use `brand-stripe` for the four-color brand stripe; follow the placement
  rules in the SCSS instructions.
- [`styles/_tokens.scss`](../../projects/main-app/src/styles/_tokens.scss) and
  [`styles/_palette.scss`](../../projects/main-app/src/styles/_palette.scss):
  reuse the appropriate design tokens rather than duplicating values.

## Shared application tools

- [`lib/firebase`](../../projects/main-app/src/lib/firebase/index.ts) exports
  `provideFirebaseConfig` and the `withFirebaseAuth`, `withFirebaseFunctions`,
  `withFirebaseFirestore`, and `withFirebaseStorage` features. Use these for
  application-level Firebase configuration and optional emulator connections;
  Functions requires a region. The existing setup is in
  [`app.config.ts`](../../projects/main-app/src/app/app.config.ts).
- [`invokeFirebaseCallableWithAbort`](../../projects/main-app/src/lib/firebase/invoke-firebase-callable-with-abort.ts)
  wraps a Firebase callable invocation for prompt `AbortError` rejection. Pass
  the optional signal to the wrapper and use the signal supplied to its callback
  for the callable; cancellation does not guarantee the backend has stopped.
- [`AuthStore`](../../projects/main-app/src/app/auth/store/auth.store.ts) exposes the
  authentication session and sign-in/sign-out methods. Reuse it instead of
  duplicating session state.
- [`matchAuthenticated` and `matchUnauthenticated`](../../projects/main-app/src/app/auth/auth-match.ts)
  provide auth-aware route matching. `AuthRoutingCoordinator` in
  [`auth-routing.ts`](../../projects/main-app/src/app/auth/auth-routing.ts)
  observes session changes and coordinates route re-evaluation. Call
  `AuthStore.signOut()` for application logout flows; the coordinator handles
  the resulting navigation.
