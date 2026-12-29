# Quick Access

Quick access is the shell-level search. It finds service-call objects and offers shortcuts without changing the dashboard until the user chooses an action.

![Annotated quick-access layout](./final-design/03-annotation-quick-access.svg)

![Quick-access results](./final-design/03-quick-access-results.svg)

## Search

Matching is partial and case-insensitive across:

- Call number.
- Site name, code, and address.
- Customer name.
- Contact name and phone.

Phone matching ignores spaces, hyphens, and parentheses. The search starts after 300 ms without typing. A newer request always replaces an older one.

The dropdown shows up to five results in each group and provides a Show all action when a group has more matches.

## Result groups and actions

| Group | Display | Selection |
|---|---|---|
| Calls | Number, site, type, status, and SLA. | Opens the call modal. |
| Sites | Site name, code, customer, and region. | Applies the exact site filter to the dashboard. |
| Contacts | Contact, phone, and site. A contact with multiple sites appears once per site. | Applies the exact site filter to the dashboard. |
| Actions | Contextual shortcuts. | Runs the named action. |

Site actions also include **Create service call**, which opens the wizard with that site selected.

**Filter dashboard by this text** clears the selected lifecycle statuses, free-text, and field filters, selects All statuses, and applies the text through the dashboard's **Free text** filter chip. It preserves the dashboard sort.

Typing alone never changes the dashboard.

## Keyboard behavior

- Up/Down moves through results.
- Enter selects the focused result.
- Escape closes the dropdown and returns focus to the input.
- Matching text is highlighted.
- Focus order follows the visible group and result order.

## States

### Loading

Keep the previous query text visible, show progress, and do not display old results as matches for the new query.

![Quick access loading](./final-design/03-quick-access-loading.svg)

### No results

Explain that nothing matched and keep the query editable.

![No quick-access results](./final-design/03-quick-access-empty.svg)

### Error

Show an explicit search failure and Retry. Do not present an error as an empty result.

![Quick access error](./final-design/03-quick-access-error.svg)

## Interaction with dialogs

- Opening a call or creation wizard leaves the dashboard loaded beneath the modal.
- Closing without a saved change preserves the dashboard's applied filters, sort, and loaded rows. Scroll position is not persisted or restored.
- Successful changes refresh the dashboard according to [01 Service Call Dashboard](./01%20Service%20Call%20Dashboard.md).
