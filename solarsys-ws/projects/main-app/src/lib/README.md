# Portable UI widgets

These standalone Angular widgets have their own CSS custom properties and
defaults. They do not require SolarSys styles. Applications can set the
properties on the widget host or an ancestor; SolarSys maps its design tokens
in [`styles/_widgets.scss`](../styles/_widgets.scss).

## Form field and text input

Import `LibFormField`, `LibFormFieldControl`, `LibTextInput`, and Angular's
`FormField` in the consuming component. Project a native input or textarea
bound with `[formField]` into `lib-form-field`. The wrapper supplies an implicit
label and displays field errors; `fieldIcon` and `fieldSuffix` are optional
projection slots. Keep form-wide errors outside the field.

```html
<lib-form-field label="Email">
  <lib-icon name="email" fieldIcon />
  <input libTextInput type="email" [formField]="form.email" />
</lib-form-field>
```

Import `LibIcon` when using the optional icon. Customize the wrapper with
`--lib-form-field-*` properties and the native control with
`--lib-text-input-*` properties, listed in their respective SCSS files.
The input has a visible border, background, and focus outline by
default. When placing it in a styled field, its border and background can be
overridden; remove its outline only when the field provides an equivalent
focus indicator.

## Icon, button, and divider

- `LibIcon`: `<lib-icon name="email" />`. The available names are exported as
  `IconName`. Icons are decorative; provide an accessible name on the
  surrounding control when needed. Set `--lib-icon-size`, `--lib-icon-color`,
  or `--lib-icon-stroke-width` to customize.
- `LibButton`: `<button libButton variant="primary" type="button">Save</button>`.
  Variants are `primary`, `secondary` (default), and `icon`. Button content is
  projected, and the native element retains its usual type and disabled
  behavior. Use the `--lib-button-*` properties in its SCSS file to customize.
- `LibDivider`: `<lib-divider />`. It exposes the separator role by default;
  add `aria-hidden="true"` for decoration. Set `--lib-divider-thickness` and
  `--lib-divider-color` to customize.

## Filters and popups

`LibFilterChip` exposes its `CdkOverlayOrigin` through `origin()` and emits
separate `openChange` and `clear` actions. Supply localized `label` and
`clearLabel`, and a consumer-computed `summary`. `LibAnchoredPopup` accepts
that origin, a localized `label`, an optional pixel `width`, and an `open` state; it projects arbitrary content, emits
`dismissed` on outside click or Escape, and restores focus to the anchor.
The application must load the CDK overlay structural styles.
For projected content with its own scrolling, `constrainContent` makes the panel
a height-constrained flex container without an outer scrollbar. Mark a projected
initial focus target with `data-popup-initial-focus` when it should take priority
over the first focusable control. Set `--lib-popup-scroll-direction` and
`--lib-popup-content-direction` together when the scrollbar should appear on a
different side from the content's reading direction.

`LibCheckboxList` accepts stable option IDs, labels and optional context,
selected IDs, and a `searchable` flag. Its `selectionChange` reports a draft;
the consumer decides when to apply it. Search is literal and retains selected
options in the visible list. Searchable lists also show removable selected-value
chips; localize their accessible names with `removeLabel`.
The chip area reserves space for approximately 1.8 rows and scrolls independently when its chips wrap;
the options list scrolls separately. Localize the empty area's explanation with
`selectionPlaceholder`. Set `--lib-checkbox-list-scroll-direction`,
`--lib-checkbox-list-content-direction`, and `--lib-checkbox-list-selection-flow`
together to control scrollbar placement without changing option and chip order.

Each widget's stylesheet lists its `--lib-popup-*`,
`--lib-checkbox-list-*`, or `--lib-filter-chip-*` customization properties.

## Table

Set `--lib-table-results-enter-duration` to opt into a viewport fade when
results appear after pending. The default is `0s`; reduced-motion preferences
disable the fade.
