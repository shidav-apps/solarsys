---
applyTo: 'projects/main-app/src/**/*.scss'
description: 'Use when styling the SolarSys service-calls application.'
---

# SolarSys SCSS guidelines

Follow the [Graphic Concept](../../documentation/specs/Graphic%20Concept.md) for visual details and the [High Level Design](../../documentation/specs/High%20Level%20Design%20v2.md) for behavior and content. The mock referenced by the graphic concept is a visual reference only.

## Visual language

- Create a calm, light, blue-tinted operational workspace: white cards on a soft canvas, moderate information density, and minimal decoration. Use color primarily to communicate status, priority, SLA, and warnings.
- Use a light scheme only. Reserve the four-color brand stripe for the top edge of the screen; do not repeat it elsewhere.
- Reuse existing shared design tokens when available. Core colors: primary `#2D52A0`, navy `#1F3B78`, body ink `#333333`, muted `#6B6B6B`, border `#E1E7F2`, canvas `#F3F6FB`, and secondary surface `#F6F8FC`.
- Use strong semantic text on soft tinted backgrounds: blue `#2D52A0` / `#E3EAF7`, green `#1E8A3A` / `#DFF3E3`, amber `#8A5A00` / `#FEF1CC`, red `#B42318` / `#FDE7E5`, magenta `#C2185B` / `#FCE4F0`, and grey `#4B5563` / `#EEF2FA`. Avoid large saturated semantic fills.
- Use Heebo for Hebrew and Roboto for Latin and numbers, with `system-ui, sans-serif` fallbacks. Body text is 13–14 px; prefer weight 600 for emphasis and reserve 700 for tiny elements.

## Layout and surfaces

- Design for Hebrew RTL throughout. Prefer logical CSS properties for spacing, alignment, and borders. Keep the logo LTR and use `unicode-bidi: plaintext` for mixed-direction values.
- Use a centered workspace up to 1600 px wide with 24 px side padding. The service-call modal is wide, with a main column and a roughly 330–380 px side column.
- Favor flat white surfaces with 1 px borders over shadows. Reserve shadows for floating elements such as menus, modals, and toasts; use a blue-tinted modal overlay.
- Use 8 px radii for inputs and buttons, 10 px for menus, 12 px for cards, 14 px for modals, and fully rounded status pills. Typical card gaps are 14–18 px and box padding 12–16 px.
- Use line icons in `currentColor`, with round caps and joins; avoid filled or multicolor icons.

## Component states

- Buttons and inputs are compact, typically 36–40 px high. Primary buttons use primary blue with a navy hover; secondary buttons use white surfaces and subtle borders.
- Keep read-only fields in the same position as editable fields, with a `#F6F8FC` fill and a lock indicator. Highlight the currently editable stage with `#FFF9EA` and a `#FBDD8A` border.
- Map statuses consistently: Awaiting blue, Scheduling amber, Handled green, Closed grey, and Reopened magenta. SLA chips include a leading dot and text; on-track is green, at-risk amber, overdue red, and no SLA grey.
- Use subtle separators, hover and selection tints for tables; use underline tabs and compact tinted status badges. Consult the graphic concept for detailed component dimensions and variants.

## Accessibility and motion

- Meet WCAG AA contrast requirements; verify palette combinations in their actual context. Do not rely on color alone for status, errors, or required fields.
- Provide a clearly visible keyboard focus indicator on every interactive element. The concept specifies a 3 px `#D6DEEF` ring with a primary border; ensure the result is distinguishable against adjacent colors. Never remove the native outline without an accessible replacement.
- Keep motion subtle, around 150 ms, and disable animations when `prefers-reduced-motion` is requested. Ensure hover-only affordances are also available to keyboard and touch users.
