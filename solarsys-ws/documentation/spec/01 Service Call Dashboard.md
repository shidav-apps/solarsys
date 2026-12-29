# Service Call Dashboard

The dashboard is the Service Calls module's home screen. It is used to find and open calls; editing occurs in the call modal.

![Annotated dashboard layout](./final-design/01-annotation-dashboard-layout.svg)

![Dashboard overview](./final-design/01-dashboard-overview.svg)

## Screen structure

1. **Module toolbar** — title, New service call, and Export CSV.
2. **Summary cards** — global operational counts and filter presets.
3. **Status controls** — multi-select lifecycle-status tabs.
4. **Filter bar** — free-text and field-filter chips.
5. **Grid** — sortable matching calls.

The dashboard initially selects **All** statuses, applies no free-text or field filters, and sorts by opening timestamp descending. The active sort is shown on the **Call** column; the dashboard never starts with a hidden filter or sort.

## Summary cards

Card counts cover all calls visible to the user and do not change with the current dashboard filter.

| Card | Filter preset |
|---|---|
| Active calls | Awaiting, Scheduling, or Handled. |
| SLA breached / at risk | Awaiting or Scheduling and either the SLA target is in the past or the server marks the call as at risk. |
| Unassigned | Awaiting or Scheduling and no technician. |
| Scheduled today | Scheduling and scheduled date is today. |
| Handled awaiting closure | Handled. |

Selecting a card clears the free-text and existing field/status filters, then applies the card's conditions through the visible controls. It preserves the active sort field and direction. Summary cards are never selected or highlighted; they are actions, not toggle controls.

![Filters applied by the Active calls card](./final-design/01-dashboard-preset.svg)

## Filtering concept

The current filter is completely represented by:

- Selected lifecycle statuses.
- Free-text value.
- Selected values in each field filter.

There are no hidden filter conditions.

### Combination rules

- Multiple values in one field combine with **OR**.
- Multiple selected lifecycle statuses combine with **OR**.
- Different fields, free text, and status selection combine with **AND**.
- Changing one control does not reset the others.
- **Clear all** selects All statuses and clears free text and field filters. It keeps the sort.
- Selected values remain visible and removable even when they produce no results.

### Status controls

Tabs provide All, Awaiting, Scheduling, Handled, Closed, and Reopened.

- **All** is selected when there is no status filter. Selecting it clears every selected status.
- Selecting any other tab while All is active replaces All with that status.
- Each non-All tab toggles independently, so any combination of lifecycle statuses can be active.
- Turning off the last selected status returns the control to All.
- Awaiting includes every Awaiting subtype. Individual Awaiting subtypes are displayed in rows but cannot be selected as dashboard filters.
- There is no separate status picker.

Tab counts are global counts for the user, independent of other filters.

### Free-text filter

Free text is one of the chips in the **Filter by** bar; it is not a second always-visible search box. Selecting **Free text** opens a small popup containing the text input, Apply, and Clear actions. After applying, the chip displays the entered value and can be reopened or removed like every other filter.

The applied value is sent to the server with the dashboard query. The server owns searchable-field coverage and matching semantics.

Quick access can explicitly apply this same free-text filter. Merely typing in quick access does not filter the dashboard.

### Field filters

| Filter | Values |
|---|---|
| Priority | Critical (`קריטית`), High (`גבוהה`), Medium (`בינונית`), or Low (`נמוכה`). |
| SLA | Has target, No SLA, Past target, At risk. At risk is supplied by the server. |
| Site | One or more exact sites. |
| Region | One or more site regions. |
| Customer | One or more exact customers. |
| Call type | One or more service-call types from the server-provided call metadata. |
| Technician | One or more technicians and/or Unassigned. |
| Billable | Billable or Not billable. |
| Creation date | Open or closed date range, Today, previous 7 days, or previous 30 days. |
| Scheduled date | Open or closed date range, Today, next 7 days, or next 30 days. |
| Free text | Text submitted to the server as part of the dashboard query. The server defines field coverage, normalization, tokenization, and matching semantics. |

Site, Customer, and Region options are derived from the complete preloaded site snapshot and deduplicated by stable identifier. They are not loaded through separate filter-option requests.

Site, Customer, Region, and Technician options use Hebrew locale-aware ascending label order, with stable identifier as the tie-breaker where applicable. Call type options preserve their server-configured order.

The filter table above defines the fixed logical and keyboard order of the controls: Priority, SLA, Site, Region, Customer, Call type, Technician, Billable, Creation date, Scheduled date, and Free text. The Filter Bar starts at one row and grows to as many rows as the active chips require. Wrapping preserves that order; it does not reorder controls to fill space or hide filters behind an overflow control. Additional rows push the grid downward.

Call-type filter options use the same server-provided configuration as call creation. The client does not maintain a separate hard-coded type list.

### Filter-chip summaries

- The selected-value summary has a 30-character display budget; the field name and separate remove action do not count toward that budget.
- One selected value of up to 30 characters is shown in full.
- One selected value longer than 30 characters is truncated within that budget and ends with an ellipsis. Its full value remains available in the popup.
- With multiple selected values, the chip shows as many complete value names as fit. When values remain, the **+N** suffix is included within the 30-character budget, where N is the number of additional selected values.
- Remove is a separate icon with a fixed position at the physical left edge of every active chip. It never participates in the RTL label or changes sides when the label contains numbers or Latin text.
- Chip summaries never change the applied filter. Opening the chip always shows every selected value.
- **Clear all** appears when any filter is active and remains visible when the bar wraps. The Filter Bar does not repeat the result count.

![Filter Bar wrapping and chip summaries](./final-design/01-dashboard-filter-bar-wrapping.svg)

This illustration predates the creation-date filter and omits that chip.

### Filter popup patterns

![Annotated filter-popup layout](./final-design/01-annotation-filter-popup.svg)

Every chip opens an anchored popup. Changes remain local to the popup until **Apply** is selected. **Clear** removes that field's selections without affecting other filters. Closing without applying keeps the previously applied filter.

#### Short-list multi-selection

Priority, SLA, region, call type, and Billable use a checkbox list without an internal search field. Multiple values can be selected, and the active chip shows the selected count or values.

![Short-list multi-selection](./final-design/01-dashboard-filter-short-list.svg)

#### Long-list multi-selection

Technician, site, and customer use a searchable multi-select popup:

- Search filters the complete once-per-SPA option snapshot locally, not the loaded grid rows.
- The trimmed search value is one case-insensitive literal substring matched against each option's label and distinguishing context. An empty value shows all options; there is no term splitting, prefix-only rule, or fuzzy matching.
- Selected values stay visible and removable while searching.
- Selection is preserved across different searches.
- Each result includes enough context to distinguish duplicate names.

![Searchable long-list multi-selection](./final-design/01-dashboard-filter-long-list.svg)

#### Free text

The popup contains one text input. Apply stores the text in the active chip and reruns the server query; the client does not perform local text matching. Clear removes it.

![Free-text popup](./final-design/01-dashboard-filter-free-text.svg)

#### Dates

The creation-date filter appears immediately before the scheduled-date filter.
Both date popups support:

- **Today**, seven-day, and 30-day quick choices. Creation choices look
  backward; scheduled choices look forward. Both include today.
- A closed range with both From and To.
- An open range with only From or only To.

Displayed dates are inclusive. From cannot be later than To. A quick choice
fills the inputs once; Apply uses the displayed dates.

The client uses local calendar midnights and converts them to UTC. The start is
inclusive and the end is exclusive, at midnight after the displayed To date.
This also handles daylight-saving changes without assuming a 24-hour day.
The illustration below shows the older scheduling labels and omits the
creation-date filter.

![Date range and presets](./final-design/01-dashboard-filter-dates.svg)

## Grid

| Column | Contents |
|---|---|
| Call | Call number and opening date. Its sort control sorts by opening timestamp. |
| Priority | Text plus four-level color marker. |
| SLA | Time remaining, overdue time, or No SLA. A server-calculated at-risk call keeps the remaining-time text and uses the warning color without an additional label. |
| Status | Exact current status, including Awaiting subtype. |
| Site | Site name, code, and region. |
| Customer | Customer name. |
| Type / diagnosis | Call type and diagnosis, plus a Billable badge when applicable. Billable is not a separate column. |
| Technician | Technician or Unassigned. |
| Scheduled | Scheduled date/time or dash. |

Every filterable field is represented in the row even when it is not currently filtered.

Selecting a row or call number opens the call modal. Keyboard focus and hover visibly identify the active row.

The grid has no per-row quick actions, selection checkboxes, or bulk-action bar. Users open a call to perform its available actions.

## Sorting

Opening timestamp through the Call column, priority, SLA target, status, site, call type, and scheduled date/time are sortable. Selecting the active heading reverses direction. The Type / diagnosis column sorts by call type; its diagnosis and Billable badge do not affect sorting.

- Null SLA and missing scheduled dates sort last in either direction.
- Priority sorts in fixed severity order: Critical, High, Medium, Low.
- Call number descending is the stable tie-breaker for every sort, including calls with the same opening timestamp.
- Sorting never changes the filter.

## Server queries and loading

Filtering and sorting run on the server across the complete accessible dataset.

- Each query returns up to 1,000 rows.
- **Load more** appends the next batch only when more matches exist.
- The grid footer shows **Showing X of Y calls**, where X is the loaded count and Y is the total matching count.
- A filter or sort change starts a fresh query and scrolls the grid to the top.
- Only the latest query may update results; late responses from earlier queries are ignored.
- A Load more failure keeps the rows already loaded and offers Retry.
- The dashboard does not poll, subscribe to live updates, or refresh silently. Its result set changes only through initial loading, filter or sort changes, Load more, Retry, and the documented refresh after a successful local create, edit, or status transition.

### Dashboard state lifetime

- One application-level singleton service holds the applied filters, active sort, loaded rows, and matching total while the current single-page application instance remains alive.
- Opening and closing call dialogs does not discard that state.
- Filter and sort state are not encoded in the URL. Dashboard links therefore do not carry the current query.
- A browser refresh or a new application instance clears the service and loads the documented default dashboard query.
- Scroll position is not stored by the service. If the dashboard component is recreated, it starts at the top.

![Load more](./final-design/01-dashboard-load-more.svg)

## Empty, loading, and error states

![No matching calls](./final-design/01-dashboard-empty.svg)

- **No matches** keeps controls and headings visible and offers Clear all.
- **No calls exist** shows New service call instead of implying that a filter removed results.
- **Loading** keeps the dashboard frame visible and replaces result content with a loading state.
- **Error** keeps the selected controls, explains the failure, and offers Retry.

![Dashboard loading](./final-design/01-dashboard-loading.svg)

![Dashboard error](./final-design/01-dashboard-error.svg)

## Export CSV

Export CSV downloads every call matching the current filter and sort, including rows not yet loaded.

- Each call is one row. Values combined visually in the grid are exported as separate data columns.
- Column order and Hebrew headers are: **מספר קריאה**, **מועד פתיחה**, **עדיפות**, **SLA**, **סטטוס**, **שם אתר**, **קוד אתר**, **אזור**, **לקוח**, **סוג קריאה**, **אבחנה**, **לחיוב**, **טכנאי**, **מועד מתוכנן**.
- The **סטטוס** value includes the Awaiting subtype when present. **לחיוב** is a separate exported value even though Billable appears as a badge in the grid.
- The comma-delimited file uses CRLF row endings and UTF-8 with a byte-order mark so Hebrew opens correctly in Excel.
- **מועד פתיחה** and **מועד מתוכנן** use `DD/MM/YYYY HH:mm` in the browser's current timezone. A missing scheduled time is an empty field.
- Priority, status, SLA, call type, diagnosis, region, and technician use the same Hebrew display values as the application. An unassigned technician is exported as **לא שויך**.
- **לחיוב** is **כן** or **לא**. Other unavailable optional values are empty fields rather than UI placeholders.
- Call numbers and site codes are emitted as spreadsheet text so Excel does not reinterpret or remove meaningful characters.
- Fields follow CSV quoting rules, and every user-controlled value is neutralized when necessary so it cannot execute as a spreadsheet formula.
- While the export is prepared, duplicate requests are disabled; failure is shown explicitly.
