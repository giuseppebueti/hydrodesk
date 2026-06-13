# Feature Specification: HydroDesk Platform

**Feature Branch**: `001-hydrodesk-platform`

**Created**: 2026-05-29

**Status**: Draft

**Input**: User description: "Use `.specify/memory/speckit-specify.md` as the source feature description."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Authenticate and Authorize Staff (Priority: P1)

Internal users need secure access to the system so administrators, dispatchers,
technicians, and accountants can only use the areas that match their roles.

**Why this priority**: Every operational workflow depends on trusted identity and
role-appropriate access.

**Independent Test**: A seeded administrator can log in, a technician can log in from
mobile, protected areas reject unauthenticated users, and role-restricted areas deny
users without permission.

**Acceptance Scenarios**:

1. **Given** valid internal user credentials, **When** the user logs in, **Then** the
   system opens the authorized work area and shows role-appropriate navigation.
2. **Given** a technician user, **When** the user tries to access administrator
   functions, **Then** access is denied with a clear message.
3. **Given** an expired session, **When** the user performs a protected action,
   **Then** the user is prompted to authenticate again without losing unrelated data.

---

### User Story 2 - Manage Customers and Installations (Priority: P2)

Office users need a reliable customer and installation registry so every request,
job, invoice, and maintenance reminder is linked to the right customer history.

**Why this priority**: Accurate customer and equipment records are the foundation for
request intake, dispatch, compliance history, and billing.

**Independent Test**: A dispatcher can create a customer, add an installation, search
by customer details, see duplicate warnings, and view intervention history for the
customer.

**Acceptance Scenarios**:

1. **Given** customer details with a phone number, **When** a dispatcher creates a
   customer, **Then** the customer becomes available for new service requests.
2. **Given** a phone or tax identifier already used by another customer, **When** an
   office user enters matching data, **Then** the system displays a duplicate warning.
3. **Given** a customer with installations and historical jobs, **When** an office user
   opens the customer detail, **Then** the full service history is visible.

---

### User Story 3 - Register Service Requests (Priority: P3)

Dispatchers need to capture maintenance, repair, installation, renovation, and
emergency requests quickly so no customer request is lost and urgent work is
prioritized.

**Why this priority**: The platform must reliably convert incoming demand into
trackable work before scheduling or execution can happen.

**Independent Test**: A dispatcher can register an emergency leak request in less
than one minute, verify it starts as received, and confirm emergency priority is
applied automatically.

**Acceptance Scenarios**:

1. **Given** an existing customer, **When** a dispatcher registers a routine request,
   **Then** the request is saved with received status and required classification.
2. **Given** an emergency request, **When** it is submitted, **Then** the system marks
   it with the highest priority by default.
3. **Given** a non-emergency request, **When** a preferred appointment date is
   provided, **Then** the date is kept with the request for scheduling.

---

### User Story 4 - Schedule and Dispatch Jobs (Priority: P4)

Dispatchers need a shared planning view to convert requests into jobs, assign active
technicians, and react to emergencies or technician unavailability.

**Why this priority**: Scheduling turns captured requests into executable field work
and prevents conflicts across technicians.

**Independent Test**: A dispatcher can view scheduled and unscheduled work, assign one
or more active technicians to each job, reassign the technician set, and confirm
assignment changes are audited.

**Acceptance Scenarios**:

1. **Given** an unscheduled service request, **When** a dispatcher schedules it,
   **Then** a job appears in the daily and weekly planning views.
2. **Given** an inactive technician, **When** a dispatcher attempts assignment,
   **Then** the system rejects the assignment.
3. **Given** a technician becomes unavailable, **When** a dispatcher reassigns the
   technician set for a job, **Then** the assignment history records who made the
   change and when.
4. **Given** a job is scheduled, **When** the dispatcher saves it, **Then** the job
   contains at least one technician.

---

### User Story 5 - Execute Technician Work Orders (Priority: P5)

Technicians need a mobile-ready worklist to start jobs, record work, upload
documentation, capture signatures, and complete assigned jobs in the field.

**Why this priority**: Field execution is where service value is delivered and where
the evidence needed for invoicing and compliance is collected.

**Independent Test**: A technician opens the mobile worklist at 375px width, starts an
assigned job, adds notes and material usage, attaches photo metadata, captures a
signature when required, and completes the job with completion notes.

**Acceptance Scenarios**:

1. **Given** a technician with assigned jobs, **When** the technician opens today's
   worklist on mobile, **Then** only assigned jobs are shown.
2. **Given** a scheduled job, **When** the technician starts it, **Then** the job
   status changes to in progress and the start time is recorded.
3. **Given** a job without completion notes, **When** the technician attempts to
   complete it, **Then** the system requires notes before completion.

---

### User Story 6 - Control Job Lifecycle and Audit Changes (Priority: P6)

The business needs explicit job status transitions so invalid workflow jumps are
blocked and critical changes remain auditable.

**Why this priority**: Lifecycle integrity protects scheduling, invoicing,
compliance, and customer communication from inconsistent job states.

**Independent Test**: Valid transitions succeed, invalid transitions return business
errors, invoicing before completion is blocked, and each transition records actor and
timestamp.

**Acceptance Scenarios**:

1. **Given** a received job, **When** a user tries to complete it without scheduling
   and starting it, **Then** the system rejects the transition unless an authorized
   override is used.
2. **Given** a completed job, **When** it is invoiced, **Then** the status changes to
   invoiced and the transition is audited.
3. **Given** any job transition, **When** the transition succeeds, **Then** the actor,
   previous state, next state, and time are recorded.

---

### User Story 7 - Track Inventory and Materials (Priority: P7)

Technicians and office users need to track parts and consumables used during jobs so
stock levels, reorder alerts, and job costs stay accurate.

**Why this priority**: Materials affect both field readiness and profitability.

**Independent Test**: A technician selects parts used on an in-progress job, stock is
reduced according to configured rules, and low-stock items appear in an alert view.

**Acceptance Scenarios**:

1. **Given** an in-progress job, **When** a technician records material usage, **Then**
   the material is linked to the job and stock balance is updated.
2. **Given** a stock item below its threshold, **When** an office user opens stock
   alerts, **Then** the item is visible as low stock.

---

### User Story 8 - Create Quotes and Invoices (Priority: P8)

Office and accounting users need quote and invoice workflows so accepted proposals
can become executable work and completed jobs can be billed promptly.

**Why this priority**: Revenue capture depends on moving from quote or job completion
to invoice without manual re-entry.

**Independent Test**: An office user creates a quote with line items, accepts it,
converts it to schedulable work, and an accountant creates an invoice from a completed
job with payment status tracking.

**Acceptance Scenarios**:

1. **Given** a quote with labor and material lines, **When** a line changes, **Then**
   totals are recalculated.
2. **Given** an accepted quote, **When** a dispatcher schedules work, **Then** the
   quote is eligible to become a job.
3. **Given** a completed job, **When** an accountant creates an invoice, **Then** the
   invoice links to the job and customer and starts with pending payment status.

---

### User Story 9 - Notify Customers on WhatsApp (Priority: P9)

Customers need timely WhatsApp updates about appointments, emergencies, job progress,
completion, and maintenance reminders.

**Why this priority**: Structured communication reduces missed appointments and
improves customer confidence without relying on informal chat tracking.

**Independent Test**: Trigger appointment, start, completion, and reminder events,
then verify notification attempts are logged and failures remain retryable without
blocking the related business action.

**Acceptance Scenarios**:

1. **Given** a scheduled appointment, **When** notification is enabled, **Then** the
   customer receives or has logged an appointment confirmation attempt.
2. **Given** a provider failure, **When** a notification send fails, **Then** the main
   job action still succeeds and the failed attempt is available for retry.
3. **Given** a maintenance due date approaching, **When** reminder rules match, **Then**
   a reminder notification attempt is created.

---

### User Story 10 - View Reports and Compliance Evidence (Priority: P10)

Administrators, dispatchers, and accountants need operational and financial reporting
so they can monitor work, spot delays, review unpaid invoices, and produce service
history evidence.

**Why this priority**: Reporting turns transactional data into management insight and
supports compliance requests.

**Independent Test**: A user filters dashboard data by date range, sees operational
and financial KPIs, exports CSV data, and opens installation service history with
notes, attachments, signatures, and maintenance dates.

**Acceptance Scenarios**:

1. **Given** completed and open jobs, **When** an administrator opens the dashboard,
   **Then** counts and response metrics reflect the selected date range.
2. **Given** unpaid invoices, **When** an accountant opens reports, **Then** unpaid
   totals and invoice details are visible.
3. **Given** an installation with service history, **When** compliance evidence is
   requested, **Then** relevant interventions, notes, attachments, signatures, and
   maintenance dates are available.

### Edge Cases

- Duplicate customers are detected but do not automatically merge records.
- Inactive customers remain visible in historical records but are not selected by
  default for new requests.
- Emergency requests can be submitted without a preferred appointment date.
- Job creation or update with zero technicians is rejected.
- A technician cannot update a job assigned to someone else unless an authorized
  override is used.
- Notification provider outages do not block job, request, quote, or invoice changes.
- Invalid job transitions return clear business errors and preserve the previous
  state.
- Photo and signature requirements can be configured by company policy while the base
  data model allows them to be optional.
- Reports with no matching data show empty results rather than stale totals.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST authenticate internal users and maintain role-based
  access for administrators, dispatchers, technicians, and accountants.
- **FR-002**: The system MUST protect restricted areas and actions from users without
  the required role.
- **FR-003**: The system MUST maintain customer records with name or company name,
  tax or VAT identifier when available, phone, WhatsApp phone, email, address, notes,
  and active status.
- **FR-004**: The system MUST warn users about likely duplicate customers based on
  phone number or tax/VAT identifier.
- **FR-005**: The system MUST maintain installations and equipment linked to
  customers with type, model, serial details, service history, and next maintenance
  date.
- **FR-006**: The system MUST register service requests with customer, location,
  request type, description, priority, source channel, and preferred appointment date
  when applicable.
- **FR-007**: The system MUST assign emergency requests the highest default priority.
- **FR-008**: The system MUST keep every new service request in received status until
  it is scheduled, held, or cancelled.
- **FR-009**: The system MUST support daily and weekly planning views with scheduled
  and unscheduled work.
- **FR-010**: The system MUST prevent assignment of jobs to inactive technicians.
- **FR-010b**: The system MUST classify technicians by seniority level using exactly:
  `JUNIOR`, `SENIOR`, `EXPERT`, `PRINCIPAL`.
- **FR-011**: The system MUST allow authorized dispatchers to assign and reassign jobs
  by technician availability, area, skills, and workload.
- **FR-011b**: The system MUST assign each job to a set of technicians with minimum
  cardinality 1.
- **FR-012**: The system MUST let technicians view only their assigned work orders by
  default.
- **FR-013**: The system MUST allow technicians to start jobs, record technical notes,
  record used materials, attach job documentation, capture signatures, and complete
  work.
- **FR-014**: The system MUST require completion notes before a job can be completed.
- **FR-015**: The system MUST enforce valid job transitions across received,
  scheduled, in progress, completed, invoiced, cancelled, and on-hold states.
- **FR-016**: The system MUST block invoicing before job completion unless an
  authorized override exists.
- **FR-017**: The system MUST record who performed each job status transition and
  when.
- **FR-018**: The system MUST maintain parts, stock quantities, minimum thresholds,
  costs, and job material usage.
- **FR-019**: The system MUST reduce stock quantities when material usage is allocated
  according to configured inventory rules.
- **FR-020**: The system MUST support quote creation with line items, totals, statuses,
  sending/exporting, acceptance, rejection, and expiration.
- **FR-021**: The system MUST allow accepted quotes to become eligible for scheduling.
- **FR-022**: The system MUST generate invoices from completed jobs or accepted quotes
  and track pending, partially paid, paid, and overdue payment states.
- **FR-023**: The system MUST keep invoices linked to the originating customer and job.
- **FR-024**: The system MUST create WhatsApp notification attempts for appointment
  confirmations, reminders, emergency acknowledgements, technician start events, job
  completion, and maintenance due reminders.
- **FR-025**: The system MUST log notification attempts with recipient, event type,
  payload summary, status, timestamp, and failure details when available.
- **FR-026**: The system MUST allow failed notification attempts to be retried without
  reversing the related business operation.
- **FR-027**: The system MUST provide dashboard and report views for open jobs,
  completed jobs, response times, invoice totals, unpaid invoices, jobs by technician,
  and interventions by type.
- **FR-028**: The system MUST allow reports to be filtered by date range and exported
  in CSV format at minimum.
- **FR-029**: The system MUST audit login attempts, master data changes, job status
  changes, assignment changes, quote decisions, invoice issuance, and notification
  outcomes.
- **FR-030**: The system MUST provide clear validation messages and preserve user work
  when recoverable errors occur.
- **FR-031**: The system MUST expose paginated list endpoints for customers,
  installations, users, and service requests, and MUST NOT load full datasets by
  default.
- **FR-032**: The office UI pages for customers, installations, users, and service
  requests MUST render lists as structured tables with explicit columns and pagination
  controls.

### Key Entities *(include if feature involves data)*

- **User**: Internal account with identity, roles, active status, and optional
  technician profile.
- **Customer**: Residential or business client with contact, billing, and status
  details.
- **Installation**: Managed equipment or plumbing system linked to a customer and
  service history.
- **Service Request**: Incoming request for maintenance, repair, installation,
  renovation, or emergency work.
- **Job**: Schedulable and executable work item derived from a service request or
  accepted quote.
- **Technician Assignment**: Link between a job and the technician responsible for
  execution over a scheduled time range.
- **Material/Part**: Inventory item with stock level, cost, and reorder threshold.
- **Job Material Usage**: Quantity of a part consumed by a job.
- **Quote**: Proposal with line items, total, lifecycle status, and customer decision.
- **Invoice**: Billing document linked to customer, job, and payment status.
- **Payment**: Registered payment amount, method, date, and reference for an invoice.
- **Attachment**: Photo or document evidence linked to a job or installation history.
- **Signature**: Customer sign-off evidence captured at job completion.
- **Notification Log**: Record of outbound customer communication attempts and
  outcomes.
- **Audit Event**: Immutable evidence of critical user or system actions.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Dispatchers can register an emergency service request in under one
  minute using an existing customer record.
- **SC-002**: Fewer than 2% of service requests remain without follow-up after 48
  hours during normal office operation.
- **SC-003**: At least 90% of active field staff can use the technician worklist and
  job completion flow from a mobile browser without office assistance.
- **SC-004**: Average time from job completion to invoice creation is less than 24
  hours for billable work.
- **SC-005**: More than 98% of eligible customer notification attempts are either
  delivered or logged with a retryable failure state.
- **SC-006**: At least 75% of scheduled maintenance reminders result in a visible
  follow-up action or recorded customer response.
- **SC-007**: Office users can find a customer, installation, request, job, invoice, or
  notification log entry in under 30 seconds when using known search details.
- **SC-008**: Administrators can produce a date-filtered operational report and CSV
  export in under two minutes.

## Constitution Alignment *(mandatory)*

- **Domain Rules**: Job lifecycle transitions, assignment rules, invoice eligibility,
  stock allocation, notification triggers, and audit requirements must be enforced by
  backend services.
- **Mobile Technician Impact**: Technician worklist, job detail, start, material
  logging, photo/signature capture, and completion flows must be verified at 375px
  width.
- **Data/API Versioning**: Customer, installation, request, job, inventory, quote,
  invoice, notification, and audit data changes require versioned schema and contract
  updates.
- **Audit/Failure Behavior**: Critical operations must be auditable; notification
  failures and recoverable validation errors must not corrupt or silently discard the
  primary business action.

## Assumptions

- HydroDesk v1 is a single-company deployment.
- Native mobile applications are out of scope for v1; technicians use a responsive
  mobile web or PWA experience.
- Customers receive structured outbound notifications, but internal users perform the
  main operational work inside HydroDesk.
- Advanced accounting integrations, full ERP features, IoT telemetry, multi-tenancy,
  and advanced route optimization are deferred beyond the MVP.
- Italian electronic invoicing export can be added later without changing the core
  invoice workflow.
