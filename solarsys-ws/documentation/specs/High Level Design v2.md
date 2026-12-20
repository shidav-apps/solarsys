# The main process

All wireframes in this document show a **modal dialog for viewing and editing a service call**. The main service-calls grid remains visible behind the modal. The application UI is in Hebrew and uses a right-to-left layout; only the SolarSys logo remains in English.

Status transitions are performed through a strip of **dedicated status-action buttons**, never through editable fields and never through a single generic "change status" control. Each legal destination status for the current state has its own explicit button; illegal destinations are simply not shown. The only destination that uses a list is "another Awaiting status": because Awaiting has several subtypes, that destination is a single button that opens a list of the awaiting statuses to choose from. The only other exception is the pre-creation screen, where the user selects the initial next status before the service call exists.

The status stepper is shown only after the service call has been created and has an actual status. It is not shown in either pre-creation screen. Once the call exists, the stepper preserves the four principal lifecycle stages — Awaiting, Scheduling, Handled, and Closed — but the active step uses the exact current status name when it is a subtype. For example, the Awaiting step displays "Awaiting Customer" when that is the current status, and the terminal step displays "Reopened" instead of "Closed" for a reopened call.

There is intentionally **no "In Execution" status**. The scheduled date and time are never locked: the manager sets them in Scheduling, and the technician may also change them at any point before the visit. The call therefore remains in Scheduling while the technician performs the service — the technician summarizes the work in the execution details during this status — and then moves directly to Handled.

### SLA and Priority

Two pieces of core information accompany the service call from the moment it is created:

- **SLA** — read-only and calculated automatically as a timestamp or as null. If an SLA agreement exists for this site and customer, then, according to the type of service, the SLA marks the target date and time by which the call should be handled; otherwise it is null. On screen it is displayed as the amount of time left (for example, "36 hours left") or as "NO SLA". The SLA appears together with the core service details in every view and can never be edited.
- **Priority** — one of four possible levels. When the call is created it receives a default value derived from the SLA and the type of problem, and the user may change it manually at any non-terminal stage.

### Consistent field layout and editability

The regular service-call fields keep the same names, position, order, and interaction pattern from creation through Awaiting, Scheduling, and Handled. Every field that is editable in Awaiting remains editable throughout those later non-terminal stages. This includes Service Call Type, Diagnosis, the optional Customer Report, Call Description, Priority, and Photos.

The site's contact people are displayed in a dedicated, always-visible side panel — not in a tab — as **read-only information** sourced from the site card. There are usually one to three contacts, and some of them are marked "to notify". Contacts are not modified from the service call: there is no marking of callers, no selection of update recipients, and no contact editing of any kind. The modal is designed for a wide FHD display and uses the full width of the screen efficiently: the side column shows the locked site, the read-only site contacts, and stage-specific summaries, while secondary information is organized into stable tabs — Call Details, Photos, and History. Vertical scrolling may be used when needed.

Stage-specific fields are shown in a separate, consistently positioned section:

- Scheduling details are editable only in Scheduling. They are shown read-only in later stages.
- Execution details are editable in Scheduling and in Handled. The technician fills them in while the call is still in Scheduling, since the service is performed in that status; in Handled they are typically revised by other personnel, such as a manager or a monitor.
- Closed and Reopened are fully read-only.

Photos are one shared collection throughout the service call lifecycle. Users may upload photos in Awaiting or Scheduling and may continue adding or updating that same collection in Handled. There are no separate "before", "after", or execution-only photo fields.

### Legal status transitions

| Current state | Legal destinations |
|---|---|
| Before creation | Scheduling or any Awaiting status |
| Awaiting | Another Awaiting status or Scheduling |
| Scheduling | Any Awaiting status or Handled |
| Handled | Closed or Reopened |
| Closed / Reopened | None |

Moving from Scheduling back to an Awaiting status deletes the scheduling details.

## Status: No Service Call yet

The user clicks "Create Service Call":

1. Choose a site.
2. Enter only the minimum service call details required to create a meaningful call:
   - Service Call Type.
   - Diagnosis.
   - Customer Report, which is optional.
   - Call Description.
3. Select the next status:
   - Scheduling by default.
   - Alternatively, one of the awaiting statuses, such as Awaiting Customer, Awaiting Stock, Awaiting C, Awaiting D, or Awaiting E.
4. Click "Create". Upon creation the SLA is calculated automatically from the site's agreement and the service call type, and the Priority receives its default value.

### Wireframe — Step 1: Choose site

![Create Service Call — choose site](./wireframes/01a-create-choose-site.svg)

**Available actions:** Search by site name, code, address, customer, or contact phone; review matching sites; select a site; or cancel. A warning clarifies that the site cannot be changed after the service call is created.

### Wireframe — Step 2: Call details

![Create Service Call — call details](./wireframes/01b-create-call-details.svg)

**Available actions:** Enter only the minimum required information: Service Call Type, Diagnosis, Call Description, and Next Status. An optional Customer Report may also be entered. The four most common service call types are Breakdown, Maintenance, Work, and Annual Inspection. They appear as quick-select options, followed by a searchable list containing additional types such as Cleaning, Inverter Replacement, Electrical Inspection, Thermal Scan, Communication Setup, Monitoring Setup, Warranty Claim, Site Survey, Installation, Relocation / Removal, and others. The next status defaults to Scheduling, but the user may choose an Awaiting status. The side panel shows the selected site and clarifies that it will be locked after creation.

Photos and any manual priority adjustment are intentionally deferred until after the call has been created and persisted. They can be completed safely in the Awaiting or Scheduling views without risking the loss of a long, unsaved creation form. The SLA and the default Priority are calculated automatically the moment the call is created, and the site's contacts are available read-only from the site card.

## Status: Awaiting ***

1. The service call can be edited.
   - Everything apart from the site can be changed:
     - Service Call Type, Diagnosis, Customer Report, Call Description, Priority, and Photos.
   - The SLA and the site contacts are displayed read-only.
2. The status-action strip shows one dedicated button per legal destination:
   - **Move to Scheduling** — a dedicated button.
   - **Another awaiting status** — a single button that opens a list of the awaiting statuses, since this is the one destination with multiple subtypes.

### Wireframe — Awaiting view

![Service call — Awaiting](./wireframes/02-awaiting.svg)

**Available actions:** Edit every field except the site, including the Service Call Type and Priority. Move forward with the dedicated "Move to Scheduling" button, or pick a different awaiting status from the "Another awaiting status" list button. Status changes are not displayed as form fields. The status path appears at the top of the modal, the SLA countdown is shown with the core details, the site contacts are shown read-only in the side column, and recent activity is shown at the bottom.

## Status: Scheduling

1. The manager adds scheduling details:
   - Date and time of the service call.
   - Assigned technician.
2. The technician may also change the date or time while the call is in Scheduling — the scheduled slot is never locked.
3. The technician performs the service while the call is still in Scheduling, and summarizes the work in the execution details:
   - Execution Description.
4. All other call details remain editable.
5. The status-action strip shows:
   - **Move to Handled** — a dedicated button, available only when all required scheduling fields are valid. It is used when the technician has performed the service.
   - **Return to Awaiting** — a button that opens the list of awaiting statuses. Selecting one requires confirmation because it deletes the scheduling details.

### Wireframe — Scheduling view

![Service call — Scheduling](./wireframes/03-scheduling.svg)

**Available actions:** Enter the scheduling details and edit the original call details, including the Service Call Type and Priority. Both the manager and the technician may update the date and time for as long as the call remains in Scheduling. While performing the service, the technician fills in the Execution Description in the execution details section. Move forward with the dedicated "Move to Handled" button once the service has been performed, or return to a specific Awaiting status via the list button, which requires confirmation because it deletes the scheduling details.

## Status: Handled

1. The technician has performed the service; the call moved here directly from Scheduling.
2. The manager reviews the service call and ensures that all necessary actions were completed.
3. The execution details that the technician filled in during Scheduling remain editable:
   - Execution Description.
   - In this stage they are typically edited by other personnel — a manager or a monitor.
4. The regular service-call fields can still be modified. The scheduling details are shown read-only.
5. The status-action strip shows the two closure outcomes as dedicated buttons:
   - **Close**.
   - **Reopen**, which automatically opens a new linked service call.

### Wireframe — Handled view

![Service call — Handled](./wireframes/04-handled.svg)

**Available actions:** Review and edit the execution description that the technician filled in during Scheduling (typically by a manager or monitor), update photos, expand the original call details, complete the review checklist, and close the call with the dedicated "Close" button or reopen it with the dedicated "Reopen" button. Returning to Awaiting or Scheduling is not allowed.

## Status: Closed

Closed is a terminal state. The complete service call remains available for viewing, but all fields are read-only and no status-action buttons are displayed.

### Wireframe — Closed

![Service call — Closed](./wireframes/05-closed.svg)

## Status: Reopened

Reopened is also a terminal state for the original service call. Its complete details remain read-only, and the screen provides a link to the automatically created follow-up service call. No status-action buttons are displayed.

### Wireframe — Reopened

![Service call — Reopened](./wireframes/06-reopened.svg)
