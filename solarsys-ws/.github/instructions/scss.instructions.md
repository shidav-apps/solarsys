---
applyTo: 'projects/main-app/src/**/*.{css,scss}'
description: 'Use when writing or modifying SolarSys CSS or SCSS.'
---

# SolarSys CSS and SCSS guidelines

Follow the [application specification](../../documentation/spec/00%20Application%20Overview.md)
and its linked specifications and designs for visual details and behavior. These
rules apply across the application, not only to the Service Calls module.
Portable widgets in `src/lib` must not depend on these application-specific
design tokens or visual rules; follow the reusable widget rules in `AGENTS.md`.
The portable `lib-table` component remains excluded from these styling guidelines.

## Structure and layout

- Nest component CSS/SCSS to reflect the corresponding component HTML hierarchy.
  Start at `:host` and nest relevant child selectors under their actual containing
  elements. Put pseudo-classes, pseudo-elements, variants and related responsive
  rules inside the selector they affect. Do not invent extra HTML wrappers merely
  to make nesting possible.
- Use SCSS nesting in `.scss` and native CSS nesting in `.css`; `&` refers to the
  current selector. Follow the real DOM relationship: do not use a direct-child
  selector when an intermediate element exists. Account for projected content and
  child component boundaries instead of assuming their internal HTML belongs to the
  parent component.
- Keep selectors as short and shallow as the actual structure permits. Do not add
  empty nesting levels for unstyled wrappers, duplicate declarations, unnecessary
  overrides, high-specificity selectors, `!important`, or complicated selector
  chains. Prefer the simplest rules that implement the design; do not introduce a
  mixin or abstraction for a one-off declaration.
- Prefer flexbox or grid for component layout and alignment. Avoid explicitly
  using `display: block` or `display: inline` for layout; normal text flow is an
  appropriate use of block/inline. Use another display value when it is genuinely
  required, such as `none` for hidden content or a native table layout. Do not
  force flex/grid onto text, images, controls, or library elements when that would
  change their semantics, intrinsic sizing, accessibility, or intended behavior.
- Target desktop widths from 1280 px upward, as specified. Use logical properties
  and flexible sizing; do not add mobile layouts or scale the interface as a canvas.

For example, given `<section class="card"><header class="card-header"><h2
class="title">...</h2></header></section>`, structure the component SCSS as:

```scss
:host {
  .card {
    display: grid;
    gap: var(--spacing-box);
    background: var(--color-surface);

    .card-header {
      display: flex;
      align-items: center;

      .title {
        color: var(--color-primary-dark);
        font-size: var(--font-size-section);
      }
    }
  }
}
```

## Design tokens

Design tokens are shared CSS custom properties for visual decisions. The global
[`styles.scss`](../../projects/main-app/src/styles.scss) loads the base color palette
from [`_palette.scss`](../../projects/main-app/src/styles/_palette.scss), then the
semantic and component tokens from [`_tokens.scss`](../../projects/main-app/src/styles/_tokens.scss).
They are available at runtime in component styles through `var(--token-name)`.
Do not `@use` either partial in component styles: both emit global `:root` rules.

Global typography and the brand stripe are loaded by `styles.scss` from
`styles/_typography.scss` and `styles/_decorations.scss`. Application mappings
from design tokens to portable widget properties live in `styles/_widgets.scss`.
Use the shared styles and approved widgets for matching roles rather than
duplicating their styles.

Choose the most specific existing token that describes the **purpose**, not just
one that happens to have the desired current value:

| Purpose | Existing tokens and usage |
|---|---|
| Brand | `--color-brand-*`, `--brand-stripe` and `--brand-stripe-height` for the brand, not general status colors. |
| General UI | `--color-primary` / `--color-primary-dark` for actions and emphasis; `--color-ink`, `--color-muted`, `--color-line`, `--color-canvas`, and `--color-surface` for text, borders, canvas and surfaces. |
| Semantic feedback | `--color-info`, `--color-success`, `--color-warning`, `--color-danger`, `--color-exception`, and `--color-neutral`, with their corresponding `-background` tokens. |
| Specific states | `--color-status-*` for lifecycle status, `--color-priority-*` for priority, `--color-row-hover` / `--color-row-selected` for rows, and `--color-highlight-*` for editable-stage highlighting. |
| Typography | `--font-family-hebrew` / `--font-family-latin`, `--font-size-*`, `--font-weight-*`, and `--line-height-base` for the appropriate text role. |
| Spacing and shape | `--spacing-*` for matching gaps and padding, `--radius-*` for the relevant surface or control, and `--border-width` for standard borders. |
| Layout and elevation | `--layout-*` for the corresponding workspace or dialog dimensions; `--shadow-dropdown`, `--shadow-modal`, and `--color-overlay` for floating surfaces. |
| Focus and motion | `--focus-ring-width`, `--focus-ring-color`, and `--transition-duration`, subject to the accessibility checks below. |

- In components, prefer semantic and specific role tokens over raw palette
  properties such as `--primary-500`; do not hard-code a color that belongs in the
  design system. Palette shade numbers generally get lighter as they decrease.
- Reuse an existing token only when its intended role matches. If a necessary
  reusable value has no appropriate token, add a clearly named semantic/component
  token in `_tokens.scss`, using palette values for colors; extend `_palette.scss`
  only if the underlying color is missing. Do not create a global token for every
  one-off structural value or duplicate an existing token.
- Token values do not override the specification. For example, the current
  `--layout-content-max-width` is 1600 px, while the specification calls for a
  workspace that can grow to 1920 px. When implementing that layout, resolve the
  token to satisfy the specification rather than hard-coding a competing value.
- Verify actual foreground/background contrast and state visibility: using a named
  token alone does not guarantee WCAG AA compliance.

## Visual language

- Create a calm, light, blue-tinted operational workspace: white cards on a soft canvas, moderate information density, and minimal decoration. Use color primarily to communicate status, priority, SLA, and warnings.
- Use a light scheme only. Place the four-color brand stripe at the top edge of the screen, except on the login page, where it belongs on the top edge of the card. Do not repeat it.
- Use `--color-primary` for actions and selection, `--color-primary-dark` for headings and primary hover, `--color-ink` for body text, `--color-muted` for secondary text, `--color-line` for borders, `--color-canvas` for the page, and `--color-surface` or `--color-surface-secondary` for surfaces.
- Pair semantic text and icon tokens with their corresponding backgrounds: `--color-info` / `--color-info-background`, `--color-success` / `--color-success-background`, `--color-warning` / `--color-warning-background`, `--color-danger` / `--color-danger-background`, `--color-exception` / `--color-exception-background`, and `--color-neutral` / `--color-neutral-background`. Avoid large saturated semantic fills.
- Use `--font-family-hebrew` and `--font-family-latin` for Hebrew and Latin respectively, and the `--font-size-*` and `--font-weight-*` tokens for typography. Prefer `--font-weight-semibold` for emphasis; reserve `--font-weight-bold` for tiny elements.

## Layout and surfaces

- Design for Hebrew RTL throughout. Prefer logical CSS properties for spacing, alignment, and borders. Keep the logo LTR and use `unicode-bidi: plaintext` for mixed-direction values.
- Use `--layout-content-max-width` and `--spacing-page-inline` for the centered workspace, subject to the specification and token note above. The service-call modal is wide, with a main column and a side column using the `--layout-modal-*` dimensions.
- Favor flat `--color-surface` surfaces with `--border-width` borders over shadows. Reserve `--shadow-dropdown` and `--shadow-modal` for floating elements; use `--color-overlay` for the modal backdrop.
- Use `--radius-input` for inputs and buttons, `--radius-menu` for menus, `--radius-card` for cards, `--radius-modal` for modals, and `--radius-pill` for status pills. Use `--spacing-card-gap` and `--spacing-box` where appropriate.
- Use line icons in `currentColor`, with round caps and joins; avoid filled or multicolor icons.

## Component states

- Buttons and inputs are compact, typically 36–40 px high. Primary buttons use primary blue with a navy hover; secondary buttons use white surfaces and subtle borders.
- Keep read-only fields in the same position as editable fields, with a `--color-surface-secondary` fill and a lock indicator. Use `--color-highlight-background` and `--color-highlight-border` for the currently editable stage.
- Use the corresponding `--color-status-*` token for each status and `--color-priority-*` for priority indicators. SLA chips include a leading dot and text; use success for on-track, warning for at-risk, danger for overdue, and neutral for no SLA.
- Use `--color-line-subtle`, `--color-row-hover`, and `--color-row-selected` for table separators and states; use underline tabs and compact tinted status badges. Consult the current specification and designs for detailed component dimensions and variants.

## Accessibility and motion

- Meet WCAG AA contrast requirements; verify palette combinations in their actual context. Do not rely on color alone for status, errors, or required fields.
- Provide a clearly visible keyboard focus indicator on every interactive element using `--focus-ring-width`, `--focus-ring-color`, and a primary border; ensure the result is distinguishable against adjacent colors. Never remove the native outline without an accessible replacement.
- Keep motion subtle with `--transition-duration`, and disable animations when `prefers-reduced-motion` is requested. Ensure hover-only affordances are also available to keyboard users.
