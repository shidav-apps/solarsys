# Service Call Creation and Editing

Service calls are created, viewed, and edited in wide modal dialogs above the dashboard. The site and its contacts stay in a fixed side column; call fields stay in consistent positions throughout the lifecycle.

![Annotated Call-details Edit-mode layout](./final-design/02-annotation-call-dialog.svg)

Opening a call through any entry point starts a fresh request for its complete latest server state. Dashboard row data identifies the call but is not used to initialize editable fields. The modal shows a loading state until that request succeeds; a failure shows Retry and Close while leaving the dashboard state unchanged.

## Lifecycle

```text
Create -> Awaiting <-> Scheduling -> Handled -> Closed
                                      `-------> Reopened + linked follow-up
```

There is no In Execution status.

| Current state | Legal destinations |
|---|---|
| Before creation | Scheduling or an Awaiting subtype. |
| Awaiting | Another Awaiting subtype or Scheduling. |
| Scheduling | An Awaiting subtype or Handled. |
| Handled | Closed or Reopened. |
| Closed / Reopened | None. |

Each legal destination has a dedicated button. There is no generic editable status field. Awaiting destinations share one button that opens the configured Awaiting-subtype list.

Awaiting subtypes are server-provided configuration. Provisional examples are **Awaiting customer**, **Awaiting inventory**, **Awaiting payment**, **Awaiting supplier**, and **Awaiting approval**. This is not a closed list: the client must display and accept any subtype returned by the server in its configured order, and the final configured values will be supplied later.

Call types, diagnosis mappings, customer-report values, quick-choice order, Awaiting subtypes, and technicians are loaded once into an application-level singleton for each authenticated single-page application instance. The dashboard, creation wizard, and call dialogs reuse that same reference-data snapshot until a browser refresh or new SPA instance loads it again.

The lifecycle stepper spans the full usable width of every service-call dialog. Its stages divide that width evenly; it does not shrink to the combined minimum width of its labels.

## Create call wizard

![Annotated create-call wizard](./final-design/02-annotation-create-wizard.svg)

### Step 1 — choose site

![Choose site](./final-design/02-call-create-site.svg)

- The complete accessible site list is loaded once into an application-level singleton for the lifetime of the authenticated single-page application instance. Every creation wizard reuses that snapshot; a browser refresh or new SPA instance loads a new list.
- Search by site name, code, address, customer, contact name, or contact phone filters that preloaded list locally; typing does not send a server request.
- Filtering runs 300 ms after the latest input change when the trimmed query contains at least two characters. A shorter or cleared query clears the result list.
- The trimmed query is one case-insensitive literal substring. A site matches when that complete substring occurs in any one searchable field; the client does not split terms, combine matches across fields, apply prefix-only matching, or perform fuzzy matching.
- All local matches are displayed; there is no result cap, pagination, or Load more action.
- The client sorts matches by site name ascending using Hebrew locale-aware comparison; identical names use site code ascending as the tie-breaker.
- Select exactly one site by selecting its result row; there is no row-level Select button.
- Selecting a row highlights it and shows the selected-site summary and read-only contacts below the results. Selection does not advance automatically.
- The site cannot be changed after creation.
- Next remains disabled until a site is selected.

### Step 2 — call details

![Enter call details](./final-design/02-call-create-details.svg)

Required fields are Call type, Diagnosis, Call description, and Next status. Customer report is an optional predefined-list selection. Priority always has a selected value.

- Call types, valid diagnoses per call type, and customer-report values are loaded from server-provided configuration; the client does not hard-code these lists.
- The server supplies the call-type order and identifies which types appear as quick choices; the complete configured list remains searchable.
- Selecting or changing Call type limits Diagnosis to values configured for that type. A previously selected diagnosis that is invalid for the new type is cleared and must be selected again.
- Customer report uses the server-provided ordered list and remains optional.
- Next status defaults to Scheduling and can be changed to an Awaiting subtype.
- Scheduling date/time and technician are not collected or required in the wizard, even when Next status is Scheduling. They are completed after creation in the Scheduling dialog.
- Priority is the fixed list Critical (`קריטית`), High (`גבוהה`), Medium (`בינונית`), and Low (`נמוכה`), in that severity order. It defaults to Medium and can be changed before creation.
- Back returns to site selection without losing entered data.
- Create validates all required fields inline.
- Site selection and entered wizard values remain local until Create succeeds; the wizard never saves a partial call.
- Closing or cancelling a dirty wizard opens the discard confirmation. A wizard becomes dirty after a site is selected or any call-detail value changes.
- Confirming **Cancel call and discard** closes the wizard without creating a call. **Continue editing** returns to the unchanged wizard.
- On success, SLA is calculated and the created call opens immediately in its new state.
- Photos are added after creation.

![Create validation](./final-design/02-call-create-validation.svg)

![Discard new call confirmation](./final-design/02-call-create-discard-confirmation.svg)

## Call dialog tabs

The call dialog has three tabs in this order: Call details, Photos, and Activity.

### Call details tab

![Call details tab](./final-design/02-call-awaiting.svg)

![Annotated Call-details Edit-mode layout](./final-design/02-annotation-call-dialog.svg)

Call details is the primary tab when a call opens. It contains the lifecycle stepper and actions, the fixed site/contact context, the regular call fields, and any fields added by the current lifecycle state.

![Call-details Edit mode](./final-design/02-call-details-edit-mode.svg)

- Every call opens in View mode. Users can move freely between tabs while in View mode.
- In Awaiting, Scheduling, and Handled, Call details is the only tab with an **Edit** action. Closed and Reopened never expose Edit.
- Edit mode keeps the same Call-details structure but enables every field the current state and permissions allow.
- While Call details is in Edit mode, the Photos and Activity tabs and every lifecycle action are disabled. The user must Save or Cancel before leaving the tab or running a transition.
- **Save changes** validates the complete Call-details tab and persists all of its staged changes atomically. Success returns to View mode and failure keeps the entered values in Edit mode with an explicit Retry path.
- **Cancel** immediately discards every staged Call-details change and returns to View mode. It does not open a confirmation because selecting Cancel is itself the deliberate discard action.
- Save is the visually dominant primary action. Cancel uses a distinct secondary treatment and is separated from Save by enough space to prevent confusion or accidental selection.
- Closing the dialog while Edit mode is dirty opens the discard confirmation. Closing while View mode is active, or while Edit mode contains no changes, requires no discard confirmation.
- Awaiting, Scheduling, and Handled expose the fields allowed in that state. Closed and Reopened render the same information using read-only controls.
- Scheduling fields and execution description occupy fixed sections below the regular call fields when they apply.
- Photos are not edited inline in Call details; the tab can show only the photo count.
- The compact recent-activity area shows the latest audit entries and links to the complete Activity tab.

#### Shared call information

- **Site** is locked after creation.
- **Site contacts** are read-only and sourced from the site record.
- A contact may carry a server-provided **Needs updating** (`לעדכון`) flag. The dialog displays it as a read-only badge; this module provides no action for editing the contact or clearing the flag.
- The call dialog does not show site history or other calls from the same site.
- **SLA** is calculated on creation and never editable. It shows time remaining, overdue time, or No SLA.
- **Priority** uses the fixed severity order Critical, High, Medium, Low. It defaults to Medium during creation and is editable during creation, Awaiting, Scheduling, and Handled.
- **Billable** is calculated by the server, read-only, and shown in the header area of every edit/view dialog. It has no editing or billing workflow in this module.
- Call type, diagnosis, customer report, call description, priority, and shared photos stay in the same positions and remain editable in all non-terminal states.
- Photos are one shared collection; there are no categories or separate before/after collections. Each photo can have an optional caption.

### Photos tab

![Photos tab](./final-design/02-call-photos-tab.svg)

![Annotated Photos-tab layout](./final-design/02-annotation-photos-tab.svg)

- Photos are available only after the call has been created.
- The Photos tab has no View/Edit mode and no tab-level Save or Cancel actions. Its explicit upload, caption, and deletion operations retain the immediate-persistence behavior below.
- The tab shows the upload area first, followed by a responsive gallery of thumbnails.
- Every thumbnail shows the optional caption, uploader, and upload time. A photo without a caption displays **No caption**.
- A call can contain at most 10 photos. Dragging files onto the upload area or selecting **Browse** accepts one or more JPG/PNG images.
- If a selected batch would exceed the remaining photo slots, the whole batch is rejected before upload and the error states how many slots remain.
- Each original file must be at most 25 MB and 50 megapixels. Invalid or undecodable files are rejected before upload.
- Before upload, the client preserves aspect ratio, never upscales, and reduces images whose longest edge exceeds 2560 pixels. JPEG output uses 85% quality; PNG input remains lossless PNG.
- Each file has independent upload progress. A failed file remains visible with its error and a Retry action; successful files are not rolled back because another file failed.
- Uploads persist immediately. Closing the dialog after a successful upload does not remove the photo.
- Selecting a thumbnail opens the photo modal. The Photos tab itself never displays an inline selection/details pane.
- The gallery updates immediately after a successful upload, caption change, or deletion.
- Photos appear in the order returned by the server. The client does not sort them or choose where a newly uploaded photo appears.
- Upload controls are hidden in Closed and Reopened; their gallery remains available for viewing.

### Photo modal

![Annotated photo-modal layout](./final-design/02-annotation-photo-edit-modal.svg)

- The photo modal contains the large preview, optional caption of at most 500 characters, uploader, upload time, and **Delete photo** action. Closing it returns to the unchanged Photos tab.
- Changing the caption in the modal persists immediately when the field loses focus or Enter is pressed. While saving, the modal shows a saving state; an error keeps the edited text and offers Retry.
- **Delete photo** in the modal opens a confirmation naming the photo. Confirming deletes it immediately, closes the photo modal, removes its thumbnail, and records the deletion in Activity.
- Upload, caption, and delete controls are available in Awaiting, Scheduling, and Handled. Closed and Reopened show the same gallery and metadata read-only.
- Duplicate upload, caption-save, and delete requests are disabled while their request is running.

### Activity tab

![Annotated Activity tab](./final-design/02-annotation-activity-tab.svg)

- Activity is a read-only, newest-first audit trail for the current service call.
- Activity never exposes an Edit action.
- Each entry shows timestamp, actor or System, action, and relevant before/after values.
- It includes creation, field edits, status transitions, scheduling changes, photo uploads/deletions/caption changes, and linked follow-up creation.
- Site history and other calls never appear in this tab.
- Entries are loaded in batches. A loading failure keeps already loaded entries and offers Retry.

## Awaiting

![Awaiting call](./final-design/02-call-awaiting.svg)

All regular call fields except site and SLA can be enabled through Call-details Edit mode. In View mode, lifecycle actions are:

- **Move to Scheduling**.
- **Another Awaiting status**.

The status stepper uses the exact Awaiting subtype.

## Scheduling

![Scheduling call](./final-design/02-call-scheduling.svg)

Scheduling adds:

- One scheduled date and time.
- Assigned technician.
- Execution description.

Date/time, technician, and execution description can be enabled through Call-details Edit mode while Scheduling. The technician performs the work while the call is still Scheduling and records the execution description. Scheduled date, scheduled time, technician, and a non-empty execution description are all required before the call can move to Handled.

The scheduling controls display and accept local date/time in the browser's current timezone. The client converts the selected instant to UTC for persistence. SLA targets and Activity timestamps are also stored in UTC and displayed in the browser timezone.

In View mode, lifecycle actions are:

- **Move to Handled**, enabled only when scheduled date, scheduled time, technician, and execution description are valid.
- **Return to Awaiting**, which requires confirmation because it deletes the scheduled date, scheduled time, technician, and execution description.

![Return to Awaiting confirmation](./final-design/02-call-return-awaiting-confirmation.svg)

## Handled

![Handled call](./final-design/02-call-handled.svg)

Scheduling details are read-only. Execution description, regular call details, and priority can be enabled through Call-details Edit mode. Photo operations remain independently available in the Photos tab.

In View mode, lifecycle actions are:

- **Close** makes the call terminal.
- **Reopen** runs one atomic server operation: the original call becomes terminal Reopened and a linked follow-up call is created in Scheduling. If either part fails, neither call is changed.

The follow-up copies the original site, call type, diagnosis, customer report, call description, and priority. It receives independent copies of every photo, including its image, caption, original uploader, and original upload time; later caption changes or deletions in either call do not affect the other. Scheduling date/time, assigned technician, and execution description start empty. The server calculates new SLA and Billable values for the follow-up rather than inheriting them from the original call.

## Closed

![Closed call](./final-design/02-call-closed.svg)

Closed is fully read-only and has no status actions. The complete call, scheduling data, execution data, photos, and activity remain visible.

## Reopened

![Reopened call](./final-design/02-call-reopened.svg)

Reopened is terminal and fully read-only. A prominent link opens its Scheduling follow-up call in the same modal layer.

## Closing and errors

- Closing a dirty Call-details Edit mode opens a discard confirmation.
- Confirming discards changes and returns to the unchanged dashboard.
- Cancel in the discard confirmation keeps the dialog open in Edit mode with its staged values.
- Cancel in the Call-details action area discards staged values immediately and returns to View mode.
- Save and transition failures keep entered values, show the error beside the action area, and allow Retry.
- Duplicate submissions are disabled while a request is running.
- Concurrent updates use **last successful write wins**. A write is not rejected because another user changed the call after it was opened; this release has no version-conflict or merge UI.

![Unsaved changes confirmation](./final-design/02-call-unsaved-changes.svg)
