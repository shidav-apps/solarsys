# Graphic Concept

This document defines the graphical concept of the new SolarSys Service Calls application.

The **visual language is derived from the interactive mock** [`liel-spec/SolarSys-Service-Calls-Demo.html`](../liel-spec/SolarSys-Service-Calls-Demo.html). That mock is **not** a reference for content or functionality — its screens, statuses and flows diverge from the agreed behaviour. For everything the screens *do*, [High Level Design v2](./High%20Level%20Design%20v2.md) is the absolute source of truth. This document extracts only the *look and feel* from the mock and applies it to the screens specified in the HLD and its wireframes.

The designed versions of the wireframes are in [`wireframes-designed/`](./wireframes-designed) and embedded in section 11.

---

## 1. Design voice

> A calm operational tool — a dispatcher's desk.

The application is a working tool used all day on a wide FHD display. The design therefore avoids decoration and noise: a light, airy, blue-tinted workspace; generous white cards on a soft blue-grey canvas; color used **only to carry meaning** (status, SLA, priority, warnings); everything else stays quiet and neutral. Density is moderate — a 13–14 px base font and compact paddings keep a lot of information on screen without feeling crowded.

## 2. Brand identity

- **Logo** — the SolarSys logo is the only Latin/LTR element in the UI. It sits at the far end of the top bar (right side in RTL).
- **Brand stripe** — a thin four-color stripe runs along the very top edge of the screen, built from the logo accent colors: yellow `#FAB719`, magenta `#E61B7A`, green `#2DA948`, blue `#2D52A0`. On the login page, a 5 px stripe appears on the card's top edge instead. The stripe is not repeated elsewhere on the same screen.
- **Light scheme only** — the application is light-mode only (`color-scheme: light`); no dark theme.

## 3. Color system

### 3.1 Core palette

| Token | Hex | Use |
|---|---|---|
| Primary | `#2D52A0` | Primary buttons, active tabs/steps, links, selection |
| Primary dark (navy) | `#1F3B78` | Headings, primary-button hover, toasts, dark surfaces |
| Primary 50 | `#EEF2FA` | Selected/hover tints, subtle fills |
| Primary 100 | `#D6DEEF` | Focus ring, selected-step tint |
| Primary 200 | `#C9D3E8` | "Done" stepper steps, hover borders, scrollbar thumbs |
| Ink | `#333333` | Body text |
| Ink 2 | `#4A4A4A` | Secondary-button text |
| Muted | `#6B6B6B` | Labels, captions, secondary text |
| Faint | `#8C9BB8` | Placeholders, disabled hints, chevrons |
| Line | `#E1E7F2` | Default 1 px borders |
| Line 2 | `#EEF2FA` | Inner separators (table rows, box headers) |
| Canvas | `#F3F6FB` | Page background |
| Surface 2 | `#F6F8FC` | Table headers, read-only fields, modal body background |

### 3.2 Semantic palette

Each semantic color comes as a **strong tone** (text/icon) on a **soft tinted background** — never saturated fills for large areas.

| Meaning | Text | Background |
|---|---|---|
| Blue (informational) | `#2D52A0` | `#E3EAF7` |
| Green (success / on track) | `#1E8A3A` | `#DFF3E3` |
| Amber (attention / in progress) | `#8A5A00` | `#FEF1CC` |
| Red (danger / overdue) | `#B42318` | `#FDE7E5` |
| Magenta (exceptional) | `#C2185B` | `#FCE4F0` |
| Grey (terminal / neutral) | `#4B5563` | `#EEF2FA` |

### 3.3 Status colors

The HLD lifecycle maps onto the semantic palette as follows (used by status badges, the stepper's current step, and anywhere a status is colored):

| Status | Color |
|---|---|
| Awaiting * (all subtypes) | Blue |
| Scheduling | Amber |
| Handled | Green |
| Closed | Grey |
| Reopened | Magenta |

### 3.4 SLA colors

The SLA is always shown as a **chip with a leading dot** (see 8.5):

| SLA state | Style |
|---|---|
| On track ("36 hours left") | Green tint |
| At risk (little time left) | Amber tint |
| Overdue | Red tint |
| NO SLA / null | Grey tint |
| Closed — met target | White, green border & text |
| Closed — missed target | White, red border & text |

### 3.5 Priority colors

Priority (four levels) is rendered as a small 3×12 px rounded vertical bar next to the level name:

| Level | Bar |
|---|---|
| Critical | `#B42318` |
| High | `#E0A100` |
| Medium | `#2D52A0` |
| Low | `#8C9BB8` |

## 4. Typography

- **Families** — **Heebo** for Hebrew, **Roboto** for Latin and numbers, falling back to `system-ui, sans-serif`. Both loaded in weights 400 / 500 / 600 / 700.
- **Base** — 13 px / 1.45 line height for the grid screen; 14 px inside the wide service-call modal.
- **Scale**
  - Page title: 20–24 px, weight 600, navy `#1F3B78`
  - Modal title: 22 px, weight 600, navy
  - Section/box headers: 15–16 px, weight 600, ink
  - Body: 13–14 px, weight 400
  - Field labels: 11.5–12 px, weight 500, muted; required marker `*` in red
  - Captions, hints, sub-text: 11.5–12 px, muted
  - KPI values: 28 px, weight 600, navy
- Weight 600 (not 700) is the default "bold"; 700 is reserved for tiny elements (avatars, alert icons).

## 5. Direction and layout

- **Full RTL.** The UI is Hebrew, right-to-left; every layout, icon placement, stepper direction and table alignment is mirrored. Only the logo remains LTR. Mixed-direction values (phone numbers, model names, codes) use `unicode-bidi: plaintext`.
- **Frame** — a sticky 56–58 px white top bar (logo, main nav with 2 px active underline, global search, avatar) under the brand stripe; content in a centered wrapper, max-width 1600 px, 24 px side padding.
- **Service-call modal** — per the HLD, calls open as a **wide modal** (≈1260–1460 px) over the dimmed grid. Internal layout: white header zone (title, status, stepper, status-action strip) and a `#F6F8FC` body split into a main column and a fixed ~330–380 px side column (locked site, read-only contacts, stage summaries).

## 6. Shape, depth and spacing

- **Corner radii** — inputs/buttons 8 px · menus 10 px · cards, boxes and KPI tiles 12 px · modals 14 px · badges/pills fully rounded.
- **Borders over shadows** — resting surfaces are flat: white fill + 1 px `#E1E7F2` border. Shadows are reserved for things that float:
  - menus / search dropdown: `0 12–16px 30–40px rgba(31,59,120,.15–.18)`
  - modals: `0 30px 80px rgba(0,0,0,.3)`
  - floating selection bar / toasts: navy surfaces with strong soft shadow.
- **Overlay dim** — `rgba(31,59,120,.28–.45)` (blue-tinted, not black).
- **Spacing rhythm** — 14–18 px gaps between cards; 12–16 px box padding; 9 px table-row padding.
- **Scrollbars** — thin, `#C9D3E8` thumb on transparent track.

## 7. Iconography

Line icons only (Lucide-style): 15 px default, 2 px stroke, round caps and joins, drawn in `currentColor`. No filled or multicolor icons. Recurring glyphs: lock 🔒 for read-only (site, contacts, SLA), pencil ✎ for editable fields, camera for photos, calendar for scheduling, plus for create.

## 8. Core components

### 8.1 Buttons

| Variant | Style |
|---|---|
| Primary | Solid `#2D52A0`, white text, hover `#1F3B78` |
| Secondary | White, `#E1E7F2` border, `#4A4A4A` text; hover border `#C9D3E8` |
| Ghost | Transparent, primary-colored text |
| Danger | Solid `#B42318`, white text |
| Disabled | 45 % opacity, not-allowed cursor |

Height 36 px (30 px small), radius 8 px, weight 500, 6 px icon gap. **Focus ring everywhere:** 3 px `#D6DEEF` ring + primary border, no native outline.

### 8.2 Form fields

- Inputs/selects: 36–40 px high, white, `#E1E7F2` border, radius 8 px; selects use a custom muted chevron.
- Textareas: min-height ~90 px, vertical resize.
- Labels above fields, 12 px weight 500; hints below in muted 11.5 px.
- Error: red border + 3 px `#FDE7E5` ring + red message.
- **Read-only fields** (SLA, locked stage data): `#F6F8FC` fill, no pencil, lock marker. Read-only is a *visual state of the same field* — same position and label as when editable.

### 8.3 Status badges

Pills: height 22 px, fully rounded, 11.5 px weight 500, tinted background + strong text per the status table (3.3). Used in the grid status column and in the modal header.

### 8.4 Status stepper

An **arrow-strip** of chevron segments (clip-path arrows pointing in reading direction — leftward in RTL), 26–32 px tall, equal widths:

- Completed steps: `#C9D3E8` fill, navy text
- Current step: solid status color (primary blue; grey when Closed; magenta when Reopened), white text
- Future steps: `#EEF2FA` fill, muted text

Shown only after the call exists; the active step carries the exact current status name (e.g. "ממתין ללקוח", "נפתח מחדש"), per the HLD.

### 8.5 SLA chip

Rounded-rectangle chip (radius 6 px, height 22 px) with a 6 px leading dot in `currentColor`, colored per 3.4. Appears beside the core details in every view; never editable.

### 8.6 Status-action strip

The dedicated status-transition buttons sit in one row directly under the stepper: the forward action as a **primary** button, the "another awaiting status" list action as a **secondary** button with a chevron, and a muted caption explaining the rule (e.g. that returning to Awaiting deletes scheduling details — that caption uses amber text). Important "next step" guidance may use the highlight banner: `#EEF2FA → #FFF9EA` gradient, `#C9D3E8` border, radius 12 px, with a 36 px primary-blue icon square.

### 8.7 Boxes (cards inside the modal)

White, 1 px `#E1E7F2` border, radius 12 px. Header row: 15 px weight 600, separated by a `#EEF2FA` line, with an optional ghost "edit" action at the far end. Body padding 14–16 px. Key/value content uses muted 11.5 px keys above 500-weight values; long text sits in a `#F6F8FC` rounded block.

### 8.8 Stage-specific section highlight

The stage section that is **editable right now** (Scheduling details in Scheduling; the manager checklist in Handled) is highlighted with a warm tint: `#FFF9EA` fill, `#FBDD8A` border, radius 12 px. Once the stage passes, the same section reverts to a normal box with read-only fields.

### 8.9 Tabs

Underline tabs (both the grid tabs and the modal's Call Details / Photos / History): 2 px bottom border in primary for the active tab, muted text otherwise; count chips in `#EEF2FA` (active: `#D6DEEF`/navy).

### 8.10 Tables (service-calls grid)

- Header: `#F6F8FC`, 12 px muted 500, sortable columns show a primary arrow.
- Rows: white, `#EEF2FA` separators, 9 px padding; hover `#F8FAFD`; selected `#F1F4FB`; focused row gets a 3 px primary start-edge bar.
- Call numbers in primary color; secondary line in 11.5 px muted; technicians as 24 px colored-initial avatars.
- Row actions (28 px icon buttons) appear on hover only.

### 8.11 Side column (in the modal)

The locked site card, the read-only contacts panel and stage summaries are standard boxes in the side column. Contacts marked "to notify" carry a small amber tag; a muted footnote states they are view-only and managed on the site card.

### 8.12 Alerts

Soft tinted boxes, radius 8–10 px, 1 px border, 18 px circular icon badge, bold title in the strong tone: red / blue / amber / magenta variants per the semantic palette.

### 8.13 Photos

Shared photo grid: `minmax(150px,1fr)` columns, 4:3 thumbnails, radius 10 px cards with caption (name, author, time) and a small white source tag overlay. Upload target: dashed `#C9D3E8` drop zone, radius 10 px, turning primary-tinted on hover/drag. A "+N" tile in `#EEF2FA`/primary opens the full set.

### 8.14 Activity / history

History rows separated by `#EEF2FA`, hover `#F6F8FC`; a highlighted (e.g. milestone) entry uses `#FFF9EA` with a 3 px `#FAB719` start-edge bar. Recent activity sits in a full-width box at the bottom of the modal.

### 8.15 Toasts and floating bar

Navy `#1F3B78` surfaces, white text, radius 10–12 px, strong soft shadow; toasts slide up 8 px on entry (disabled under reduced-motion). The multi-select floating bar is the same navy pill centered at the bottom.

### 8.16 KPI tiles (grid screen)

White 12 px-radius tiles acting as filter buttons: muted 12 px label, 28 px navy value, muted sub-line, and a 3 px colored bottom accent bar (blue / red / yellow / light-blue / green). Active tile: primary border + focus ring.

## 9. Editability styling across the lifecycle

Consistent with the HLD's "same fields, same places" rule, editability is communicated **only** through field state, never by moving things around:

| State | Treatment |
|---|---|
| Editable field | White input, pencil ✎ next to label |
| Read-only field | `#F6F8FC` fill, lock 🔒 next to label, no chevron/pencil |
| Stage section editable now | Warm highlight box (8.8) |
| Terminal views (Closed / Reopened) | Every field read-only; no status-action strip; Reopened adds a highlighted linked-call bar with a primary-colored link to the follow-up call |

## 10. Motion and accessibility

- Micro-transitions only (~150 ms): search field widening, hover tints, toast entry. `prefers-reduced-motion` disables animation.
- One consistent focus ring (3 px `#D6DEEF`) on all interactive elements; keyboard shortcuts surfaced via `kbd` chips (bordered, 11 px).
- Color is never the only signal: SLA chips include text, statuses include names, required fields include `*`.

## 11. Designed wireframes

Exact re-draws of the HLD wireframes with the visual design applied (layout and content per HLD; look per this document):

### Create — Step 1: Choose site
![Designed — choose site](./wireframes-designed/01a-create-choose-site.svg)

### Create — Step 2: Call details
![Designed — call details](./wireframes-designed/01b-create-call-details.svg)

### Awaiting
![Designed — awaiting](./wireframes-designed/02-awaiting.svg)

### Scheduling
![Designed — scheduling](./wireframes-designed/03-scheduling.svg)

### Handled
![Designed — handled](./wireframes-designed/04-handled.svg)

### Closed
![Designed — closed](./wireframes-designed/05-closed.svg)

### Reopened
![Designed — reopened](./wireframes-designed/06-reopened.svg)
