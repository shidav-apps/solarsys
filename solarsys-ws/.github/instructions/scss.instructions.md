---
applyTo: 'projects/main-app/src/**/*.scss'
description: 'Use when styling the SolarSys service-calls application.'
---

# SolarSys SCSS guidelines

Follow the [Graphic Concept](../../documentation/specs/Graphic%20Concept.md) for visual details and the [High Level Design](../../documentation/specs/High%20Level%20Design%20v2.md) for behavior and content. The mock referenced by the graphic concept is a visual reference only.

## Design tokens

- Use the global CSS custom properties with `var(--token-name)`; they are loaded by `styles.scss` and work at runtime, including in component styles. Do not `@use` the token or palette partials in component styles, since they emit global `:root` rules.
- Use the most specific applicable token from [`_tokens.scss`](../../projects/main-app/src/styles/_tokens.scss): component/state tokens such as `--color-status-awaiting` or `--color-row-hover` for those exact uses; role tokens such as `--color-primary`, `--color-canvas`, or `--color-danger` for general uses.
- Use the system colors in [`_palette.scss`](../../projects/main-app/src/styles/_palette.scss) to define or extend role and component tokens, rather than hard-coding colors in component styles. Palette names indicate color and shade, such as `--primary-500` or `--yellow-100`; lower numbers are lighter.
- Reuse typography, spacing, radius, layout, shadow, focus, and transition tokens where they fit. If no token matches the intended design, add a suitable shared token rather than substituting an unrelated one.

## Visual language

- Create a calm, light, blue-tinted operational workspace: white cards on a soft canvas, moderate information density, and minimal decoration. Use color primarily to communicate status, priority, SLA, and warnings.
- Use a light scheme only. Place the four-color brand stripe at the top edge of the screen, except on the login page, where it belongs on the top edge of the card. Do not repeat it.
- Use `--color-primary` for actions and selection, `--color-primary-dark` for headings and primary hover, `--color-ink` for body text, `--color-muted` for secondary text, `--color-line` for borders, `--color-canvas` for the page, and `--color-surface` or `--color-surface-secondary` for surfaces.
- Pair semantic text and icon tokens with their corresponding backgrounds: `--color-info` / `--color-info-background`, `--color-success` / `--color-success-background`, `--color-warning` / `--color-warning-background`, `--color-danger` / `--color-danger-background`, `--color-exception` / `--color-exception-background`, and `--color-neutral` / `--color-neutral-background`. Avoid large saturated semantic fills.
- Use `--font-family-hebrew` and `--font-family-latin` for Hebrew and Latin respectively, and the `--font-size-*` and `--font-weight-*` tokens for typography. Prefer `--font-weight-semibold` for emphasis; reserve `--font-weight-bold` for tiny elements.

## Layout and surfaces

- Design for Hebrew RTL throughout. Prefer logical CSS properties for spacing, alignment, and borders. Keep the logo LTR and use `unicode-bidi: plaintext` for mixed-direction values.
- Use `--layout-content-max-width` and `--spacing-page-inline` for the centered workspace. The service-call modal is wide, with a main column and a side column using the `--layout-modal-*` dimensions.
- Favor flat `--color-surface` surfaces with `--border-width` borders over shadows. Reserve `--shadow-dropdown` and `--shadow-modal` for floating elements; use `--color-overlay` for the modal backdrop.
- Use `--radius-input` for inputs and buttons, `--radius-menu` for menus, `--radius-card` for cards, `--radius-modal` for modals, and `--radius-pill` for status pills. Use `--spacing-card-gap` and `--spacing-box` where appropriate.
- Use line icons in `currentColor`, with round caps and joins; avoid filled or multicolor icons.

## Component states

- Buttons and inputs are compact, typically 36–40 px high. Primary buttons use primary blue with a navy hover; secondary buttons use white surfaces and subtle borders.
- Keep read-only fields in the same position as editable fields, with a `--color-surface-secondary` fill and a lock indicator. Use `--color-highlight-background` and `--color-highlight-border` for the currently editable stage.
- Use the corresponding `--color-status-*` token for each status and `--color-priority-*` for priority indicators. SLA chips include a leading dot and text; use success for on-track, warning for at-risk, danger for overdue, and neutral for no SLA.
- Use `--color-line-subtle`, `--color-row-hover`, and `--color-row-selected` for table separators and states; use underline tabs and compact tinted status badges. Consult the graphic concept for detailed component dimensions and variants.

## Accessibility and motion

- Meet WCAG AA contrast requirements; verify palette combinations in their actual context. Do not rely on color alone for status, errors, or required fields.
- Provide a clearly visible keyboard focus indicator on every interactive element using `--focus-ring-width`, `--focus-ring-color`, and a primary border; ensure the result is distinguishable against adjacent colors. Never remove the native outline without an accessible replacement.
- Keep motion subtle with `--transition-duration`, and disable animations when `prefers-reduced-motion` is requested. Ensure hover-only affordances are also available to keyboard and touch users.
