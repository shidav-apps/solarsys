---
applyTo: 'projects/main-app/src/**/*.{ts,html,scss}'
description: 'Use when integrating or modifying the shared lib-table component.'
---

# Using lib-table

Use the existing table in `projects/main-app/src/lib/lib-table` for tabular data
when its behavior meets the feature's requirements. The public exports are in
`index.ts`; import `LibTableModule` in a standalone consumer's `imports`. The
library currently uses an NgModule internally; consuming it does not require the
feature to use an NgModule.

The table renders the provided array, virtualizes rows, offers selection and local
or external sorting, and supports column templates. It **does not filter, fetch,
paginate, export, or handle request errors**. The parent owns these operations and
the data supplied to the table.

## Basic use

The following fragments belong in the consumer's separate TypeScript and HTML
files. Adjust the import path to the consumer's location.

```ts
import { signal } from '@angular/core';
import {
  LibTableColumnDefinition,
  LibTableKeyType,
  LibTableModule,
  SortDetails,
} from '../../lib/lib-table';

interface Item {
  id: string;
  name: string;
  count: number;
}

// Include LibTableModule in the component's imports.
readonly rows = signal<Item[]>([]);
readonly columns: LibTableColumnDefinition<Item>[] = [
  { id: 'name', header: 'Name', value: (item) => item.name, width: { basis: 180, grow: 1 } },
  { id: 'count', header: 'Count', value: (item) => item.count, width: 100 },
];
readonly trackById = (item: Item) => item.id;
readonly selected = signal<LibTableKeyType | null>(null);
readonly sort = signal<SortDetails>({ column: 'name', direction: 'asc' });
readonly pending = signal(false);
```

```html
<lib-table
  [data]="rows()"
  [columns]="columns"
  [trackBy]="trackById"
  selectionMode="select"
  [(selected)]="selected"
  [sortable]="true"
  [(sort)]="sort"
  sortMode="internal"
  [pending]="pending()"
/>
```

- `data` accepts an array or `null` (`null` is rendered as empty). Replace/update
  reactive arrays when data changes; do not mutate a signal's array in place.
- Provide stable, unique primitive keys via `trackBy` for object rows, especially
  when filtering, refreshing or replacing objects. The default tracks the object
  itself; selection uses strict key equality, so recreated objects are different.
- A column's `id` must uniquely identify it and is also used for sorting and
  templates. `header` defaults to `id`. A `value` selector returns a string or
  number and supplies the default cell text and local sort value. Without one,
  the default cell text is `String(item)` and the column is not sortable.
- Width is pixels (`width: 100`) or `{ basis, grow }`; the default basis is 100 px
  and default grow is zero. The table currently hides horizontal overflow: choose
  widths that fit the available desktop space.
- Header appearance and viewport direction can be customized with the
  `--lib-table-header-*`, `--lib-table-viewport-direction`, and
  `--lib-table-row-direction` CSS properties, without app-specific library styles.
- Virtual scrolling uses fixed-height rows; `rowHeight` defaults to 40 px. Constrain
  the table host's maximum height in the consumer and make sure actual row height,
  including spacing, matches the configured value. Verify scrolling and focus in
  the feature rather than assuming virtualized rows are always in the DOM.

## Templates

Place a `lib-column` inside `lib-table` with an `id` matching an entry in
`columns`. Use `ng-template` with `libCell` and/or `libHeader`; omit either
template to use its default.

```html
<lib-table [data]="rows()" [columns]="columns" [trackBy]="trackById">
  <lib-column id="name">
    <ng-template libHeader let-header let-columnId="id">
      {{ header }}
    </ng-template>
    <ng-template libCell let-value let-item="item" let-selected="selected">
      <strong>{{ value }}</strong>
    </ng-template>
  </lib-column>
</lib-table>
```

The header context exposes `$implicit` (header text) and `id` (column ID).
The cell context exposes `$implicit` (selected value), `item` (the complete
original row), and `selected` (whether its key matches the selected key). Only
use a context value where needed. The current public template context is broadly
typed rather than generic per row; do not assume the compiler proves the type
of `item`, or add unchecked casts to hide a type mismatch.

## Sorting and asynchronous data

- `sortable` defaults to `false`. When enabled, a column with a `value` selector
  is sortable. `sort` is a two-way model with `{ column, direction }`; directions
  are `''`, `'asc'`, and `'desc'`. The initial value is
  `{ column: '', direction: '' }`.
- `sortMode` defaults to `'internal'`. Internal mode sorts **only the provided
  rows**, using the selected string/number value and the table's built-in comparison.
  Selecting a new column starts ascending; selecting the active column toggles
  ascending/descending. It does not provide custom comparators, locale-specific
  sorting, or domain-specific null/tie-break rules.
- Use `sortMode="external"` when the complete dataset is sorted by an API. Header
  interaction updates the sort model and indicator but does not reorder input
  rows. Bind the model to the feature state and respond to `sortChange` by starting
  a new query; do not rely on the table to make the request.
- For paginated data, sort the **complete matching dataset before pagination**,
  including the required tie-breaks and null ordering. Do not locally sort just
  the loaded page and call it server-side sorting. The caller handles resets,
  loading more, cancellation or stale-response protection, and errors.
- Set `pending` while a sort, filter or other data request is running. It defaults
  to `false`; when true, the table keeps the header, shows a loading message and
  hides the viewport without discarding its data. It sets `aria-busy`. The parent
  sets `pending` back to false after success or failure and presents any error.
  This input does not disable sort interaction or manage requests.

## Selection

- `selectionMode` defaults to `'none'`; `'click'` makes rows appear clickable, and
  `'select'` additionally shows the selected-row styling. The two-way `selected`
  model contains the tracked key or `null`. Clicking the same key again toggles
  it to `null`.
- The current implementation invokes the selection toggle on every row click,
  including in `'none'` mode. Do not assume `'none'` suppresses `selectedChange`,
  or use `selectedChange` alone as a guaranteed row-activation event. Selection is
  not automatically cleared when the data changes; the parent owns any reset.
- Sort headers use native buttons, and the focused virtual viewport supports
  arrow, Page, Home and End scrolling. Rows do not provide keyboard activation.
  Do not assume selection is activation; a feature that opens rows must implement
  and verify accessible activation and virtual-scroll focus behavior.
