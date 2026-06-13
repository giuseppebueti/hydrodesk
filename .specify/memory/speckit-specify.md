# Speckit Specify — HydroDesk

This specification defines the functional, technical, and delivery requirements for **HydroDesk**, a plumbing and HVAC service management platform composed of two projects: an Angular frontend using Angular Material, and a Spring Boot backend using JPA and PostgreSQL, with REST APIs and WhatsApp notifications.

---

## 1. Product Scope

HydroDesk supports the end-to-end operational lifecycle of a plumbing services company:

- customer registration and installation history
- service request intake
- planning and dispatching of technicians
- field execution tracking
- quote and invoice generation
- inventory management
- regulatory and operational reporting
- customer notifications through WhatsApp

The system must support ordinary maintenance, boiler repair, new installations, bathroom and kitchen renovation works, and emergency interventions for water leaks and similar urgent issues.

---

## 2. Projects in Scope

### 2.1 Frontend Project

**Project name:** `hydrodesk-frontend`

**Technology constraints:**
- Angular 18+
- TypeScript
- Angular Material (Google Material Design / MDC components)
- Angular CDK where useful
- Responsive UI for desktop and mobile
- PWA-ready for field technicians

**Frontend responsibilities:**
- authentication screens and session handling
- dashboards and lists
- job calendar and dispatch screens
- customer and installation management forms
- technician work-order screens
- quote and invoice views
- reporting screens
- notification and status visibility

### 2.2 Backend Project

**Project name:** `hydrodesk-backend`

**Technology constraints:**
- Spring Boot 3.x
- Java 21 preferred
- Spring Web for REST endpoints
- Spring Data JPA
- PostgreSQL
- Bean Validation
- Liquibase for schema migration
- Spring Security with JWT-based authentication

**Backend responsibilities:**
- expose REST APIs for all business capabilities
- enforce business rules and state transitions
- persist domain data in PostgreSQL
- manage audit and reporting data
- generate and track quotes and invoices
- send WhatsApp notifications asynchronously

---

## 3. User Roles

| Role | Description |
|---|---|
| Administrator | Configures master data, users, price lists, system options |
| Dispatcher / Back Office | Registers requests, schedules jobs, assigns technicians, follows operations |
| Technician / Plumber | Executes work, updates job status, uploads photos, logs hours and materials |
| Accountant | Reviews completed jobs, issues invoices, tracks payments |
| Customer | Requests service, receives updates, confirms appointments, signs completion |

---

## 4. Functional Modules

### 4.1 Authentication and Authorization

The system shall provide authenticated access for internal users.

#### Requirements
- login with username/password
- JWT access token based session
- role-based access control by profile
- protected routes on frontend
- unauthorized API access must return 401 or 403 as appropriate

#### User stories
- As an administrator, I want to manage users and roles so that access is restricted correctly.
- As a dispatcher, I want to log in and access only office functions.
- As a technician, I want to log in from mobile and see only my assigned jobs.

#### Acceptance criteria
- Given valid credentials, when the user logs in, then the system returns an access token and the frontend opens the authorized area.
- Given a technician user, when the user tries to access administration pages, then access is denied.
- Given an expired token, when an API call is made, then the backend returns 401.

---

### 4.2 Customer Management

The system shall maintain a full customer registry for private and business clients.

#### Data points
- full name / company name
- tax or VAT identifier when applicable
- phone number
- WhatsApp-enabled phone number
- email
- address
- notes
- status (active / inactive)

#### User stories
- As a dispatcher, I want to create and edit customers so that all interventions are linked to a single record.
- As an office user, I want to search customers by name, phone, or address.
- As an administrator, I want to deactivate customers without deleting historical data.

#### Acceptance criteria
- Duplicate customer warnings must appear when phone number or tax/VAT data already exists.
- Customer detail page must show the full intervention history.
- Inactive customers must remain visible in history but not be selectable by default for new requests.

---

### 4.3 Installation and Equipment Registry

The system shall store installations and managed equipment linked to customers.

#### Supported assets
- boilers
- water heaters
- sanitary fixtures
- kitchen and bathroom plumbing systems
- washing machines and dishwashers managed by plumbing installation
- generic hydraulic systems and components

#### User stories
- As a dispatcher, I want to register a boiler with model and serial number.
- As a technician, I want to review installation history before going on site.
- As an office user, I want to see upcoming maintenance deadlines for each installation.

#### Acceptance criteria
- Each installation must belong to one customer.
- Each installation must support a service history timeline.
- Next maintenance date must be editable and reportable.

---

### 4.4 Service Request Intake

The system shall register incoming service requests from phone, office, or digital channels.

#### Request types
- routine maintenance
- boiler repair and support
- new installation
- renovation work
- emergency intervention

#### Required fields
- customer
- location
- request type
- description
- urgency / priority
- preferred appointment date if not emergency
- source channel

#### User stories
- As a dispatcher, I want to register a new leak emergency request in less than one minute.
- As an office user, I want to classify a request by type and urgency.
- As a customer service operator, I want to attach notes and photos if available.

#### Acceptance criteria
- Emergency requests must be flagged with the highest priority by default.
- Every request must enter the lifecycle with status `RECEIVED`.
- A request can be converted into one or more jobs according to the business workflow.

---

### 4.5 Scheduling and Dispatching

The system shall support planning and assignment of jobs to technicians.

#### Capabilities
- shared agenda/calendar
- technician availability management
- assignment by area, skills, and workload
- manual drag-and-drop planning on calendar
- emergency override scheduling

#### User stories
- As a dispatcher, I want to view all jobs by day and technician.
- As a dispatcher, I want to reassign a job when a technician becomes unavailable.
- As a dispatcher, I want emergency interventions to appear prominently.

#### Acceptance criteria
- A job cannot be assigned to an inactive technician.
- Calendar must support daily and weekly views.
- The UI must show unscheduled jobs separately from scheduled jobs.
- Reassignment must be tracked in audit data.

---

### 4.6 Job Execution for Technicians

The system shall allow technicians to execute and document work orders.

#### Capabilities
- view assigned jobs
- start job
- pause or resume if needed
- complete job
- enter technical notes
- enter used materials
- upload photos before/during/after
- capture customer signature

#### User stories
- As a technician, I want to open today’s jobs from mobile.
- As a technician, I want to mark arrival and start time.
- As a technician, I want to upload photos showing the problem and the completed fix.
- As a technician, I want the customer to sign at the end of the intervention.

#### Acceptance criteria
- A technician can only update jobs assigned to them, unless an administrator overrides.
- `COMPLETED` jobs must require at least completion notes.
- Signature and photo uploads are optional in the data model but configurable as mandatory by company policy.

---

### 4.7 Job Lifecycle and State Machine

The backend shall manage explicit job status transitions.

#### Standard lifecycle
- `RECEIVED`
- `SCHEDULED`
- `IN_PROGRESS`
- `COMPLETED`
- `INVOICED`
- optional exception states: `CANCELLED`, `ON_HOLD`

#### Rules
- only valid transitions are allowed
- invalid transitions must return business validation errors
- transition events must be auditable

#### Acceptance criteria
- A job cannot move from `RECEIVED` directly to `COMPLETED` without an explicit bypass permission.
- A job cannot be invoiced before completion.
- Every transition must store who performed it and when.

---

### 4.8 Inventory and Materials

The system shall manage parts and consumables used during interventions.

#### Capabilities
- material/part master data
- stock quantity
- minimum threshold
- cost tracking
- usage allocation by job
- low stock alerts

#### User stories
- As a technician, I want to select used parts from a list.
- As a dispatcher or warehouse user, I want to know current stock availability.
- As an administrator, I want alerts for low stock items.

#### Acceptance criteria
- Material usage must be linked to a completed or in-progress job.
- Stock quantities must decrease after material allocation according to configured rules.
- Items below threshold must be visible in a dedicated alert list.

---

### 4.9 Quotes and Estimates

The system shall generate quotes for installation, replacement, and renovation work.

#### Capabilities
- create quote from request or job
- add labour, materials, travel, and additional costs
- calculate totals
- set quote status
- export or send to customer

#### User stories
- As an office user, I want to prepare a quote for a bathroom renovation.
- As an administrator, I want configurable price lists.
- As a dispatcher, I want accepted quotes to be converted into executable jobs.

#### Acceptance criteria
- Quote totals must be recalculated automatically after each line change.
- Quote status values include `DRAFT`, `SENT`, `ACCEPTED`, `REJECTED`, `EXPIRED`.
- Accepted quotes must become eligible for job scheduling.

---

### 4.10 Invoicing and Payments

The system shall support invoice generation and payment tracking.

#### Capabilities
- invoice generation from completed jobs or accepted quotes
- invoice numbering
- issue date and due date
- payment status tracking
- payment method registration
- support for Italian electronic invoicing export in a later or configurable phase

#### User stories
- As an accountant, I want to issue invoices from completed jobs.
- As an accountant, I want to track whether an invoice is paid or overdue.
- As an administrator, I want to view profitability by service type.

#### Acceptance criteria
- Only completed jobs can generate invoices unless override permission exists.
- Payment states must include at least `PENDING`, `PARTIALLY_PAID`, `PAID`, `OVERDUE`.
- Invoices must remain linked to the originating job and customer.

---

### 4.11 WhatsApp Notifications

The backend shall send WhatsApp notifications for key lifecycle events.

#### Events in scope
- appointment confirmation
- reminder before appointment
- emergency request received
- technician started intervention
- intervention completed
- maintenance due reminder

#### Technical requirements
- notifications must be sent asynchronously
- notification attempts must be logged
- failures must not block the main transaction
- provider implementation must be replaceable

#### User stories
- As a customer, I want to receive appointment confirmations on WhatsApp.
- As a dispatcher, I want customers to be reminded automatically.
- As an administrator, I want to review sent and failed notifications.

#### Acceptance criteria
- Each notification must create a log entry with recipient, event type, payload summary, status, and timestamp.
- Notification failures must be retriable.
- Template-based messages must support variable substitution.

---

### 4.12 Reporting and Dashboards

The system shall expose operational and financial dashboards.

#### KPIs
- open jobs
- completed jobs
- average response time
- emergency response time
- invoice totals
- unpaid invoices
- jobs by technician
- interventions by type

#### User stories
- As an administrator, I want a dashboard of daily operations.
- As a dispatcher, I want to know which jobs are delayed.
- As an accountant, I want to review unpaid invoices.

#### Acceptance criteria
- Dashboard filters must include date range.
- KPIs must be consistent with transactional data.
- Reports must be exportable in CSV at minimum.

---

## 5. Frontend Specification

### 5.1 UI Principles
- use Angular Material components as the default design system
- support desktop and mobile layouts
- provide accessible forms and navigation
- use route guards for protected areas
- use snackbars/dialogs only for secondary feedback; important outcomes must also appear in-page

### 5.2 Main Routes

| Route | Purpose |
|---|---|
| `/login` | Authentication |
| `/dashboard` | Overview and KPIs |
| `/customers` | Customer list |
| `/customers/:id` | Customer detail and history |
| `/installations` | Installation registry |
| `/requests` | Service request list |
| `/requests/new` | New request form |
| `/jobs` | Job list |
| `/jobs/calendar` | Planning and dispatching calendar |
| `/jobs/:id` | Job detail |
| `/technician/my-jobs` | Technician mobile worklist |
| `/inventory` | Parts and stock |
| `/quotes` | Quote list |
| `/invoices` | Invoice list |
| `/reports` | Reporting area |
| `/admin/users` | User management |

### 5.3 Feature Areas
- Core: auth, shell, interceptors, error handling
- Customers: CRUD, history timeline
- Installations: CRUD, maintenance reminders
- Requests: intake and classification
- Jobs: list, detail, workflow, assignment
- Calendar: dispatch board
- Technician: mobile optimized views
- Inventory: stock and usage
- Quotes: draft and approval handling
- Invoices: issue and status
- Reports: KPI widgets and filters
- Admin: users, roles, price lists, settings

### 5.4 Frontend State and Data Access
- use Angular services for API communication
- use typed DTO interfaces/models
- use Signals or RxJS depending on complexity, but prefer a clear and minimal pattern
- central HTTP interceptor for JWT token and error handling
- lazy load feature areas

---

## 6. Backend Specification

### 6.1 Package Structure

Recommended package grouping:
- `config`
- `security`
- `controller`
- `service`
- `repository`
- `entity`
- `dto`
- `mapper`
- `notification`
- `exception`
- `audit`

### 6.2 Core REST Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/auth/login` | Authenticate user |
| GET | `/api/v1/customers` | List customers |
| POST | `/api/v1/customers` | Create customer |
| GET | `/api/v1/customers/{id}` | Get customer detail |
| PUT | `/api/v1/customers/{id}` | Update customer |
| GET | `/api/v1/installations` | List installations |
| POST | `/api/v1/installations` | Create installation |
| GET | `/api/v1/requests` | List service requests |
| POST | `/api/v1/requests` | Create service request |
| POST | `/api/v1/requests/{id}/schedule` | Convert/schedule request |
| GET | `/api/v1/jobs` | List jobs |
| GET | `/api/v1/jobs/{id}` | Get job detail |
| POST | `/api/v1/jobs/{id}/assign` | Assign technician |
| POST | `/api/v1/jobs/{id}/start` | Start job |
| POST | `/api/v1/jobs/{id}/complete` | Complete job |
| POST | `/api/v1/jobs/{id}/materials` | Add used material |
| POST | `/api/v1/jobs/{id}/photos` | Upload photo metadata/file ref |
| POST | `/api/v1/jobs/{id}/signature` | Save signature |
| GET | `/api/v1/inventory/parts` | List parts |
| POST | `/api/v1/quotes` | Create quote |
| POST | `/api/v1/quotes/{id}/accept` | Accept quote |
| POST | `/api/v1/invoices` | Create invoice |
| GET | `/api/v1/reports/kpi` | KPI dashboard data |
| GET | `/api/v1/notifications` | Notification logs |

### 6.3 Persistence Requirements
- all domain entities stored in PostgreSQL
- JPA entities must use explicit relationships and fetch strategy choices
- auditing fields required on main entities: createdAt, createdBy, updatedAt, updatedBy
- Liquibase changesets mandatory for each schema change

### 6.4 Notification Architecture
- define `NotificationService` abstraction
- define `WhatsAppNotificationService` implementation contract
- support pluggable provider adapters
- notification dispatch must be async
- log results to `notification_log`

---

## 7. Domain Rules

- a customer may have many installations
- a service request belongs to one customer
- a service request may produce one or more jobs if the workflow requires
- a job belongs to one request
- a job may be assigned to one technician at a time
- a completed job may generate zero or one invoice in v1
- materials consumed by a job affect inventory balance
- notifications are event-driven and tied to domain actions

---

## 8. Audit and Compliance

The system shall maintain an audit trail for critical operations.

### Must be audited
- login attempts
- create/update/delete on master data
- job status changes
- technician assignment changes
- quote acceptance or rejection
- invoice issuance
- notification sending attempts and outcomes

### Compliance-ready data areas
- intervention history by installation
- maintenance dates
- technical notes and attachments
- signatures and completion timestamps

---

## 9. Non-Functional Requirements

### Performance
- list endpoints must support pagination, sorting, and filtering
- dashboard endpoints should respond fast enough for office usage, target under 2 seconds in normal conditions
- frontend should lazy load feature routes

### Security
- JWT-based authentication
- RBAC enforced both in UI and backend
- password handling according to Spring Security best practices
- auditability for security-sensitive actions

### Reliability
- WhatsApp failures must not roll back successful business operations
- backend operations must be transactional where business consistency requires it
- failed notification sends must be retryable

### Maintainability
- backend must use layered architecture with DTO separation
- frontend must be structured by features
- API contracts must be versioned under `/api/v1`

### Deployment
- frontend and backend are separate deployable projects
- backend depends on PostgreSQL
- local development should be possible with Docker Compose

---

## 10. MVP Boundaries

The first implementation should focus on:
- authentication
- customer management
- installation registry
- service request intake
- scheduling and assignment
- technician job execution
- job lifecycle
- invoice basics
- WhatsApp notifications
- KPI dashboard basics

Deferred after MVP:
- advanced accounting integrations
- IoT integrations
- multi-tenant support
- native mobile apps
- advanced route optimization

---

## 11. Delivery Notes for Implementation

### Frontend implementation expectations
- generate Angular app structure by features
- use Angular Material tables, forms, dialogs, datepickers, cards, sidenav, toolbar
- prioritize maintainability and mobile usability over visual experimentation
- build forms with validation messages and typed models

### Backend implementation expectations
- generate Spring Boot project with modular package structure
- define entities, repositories, services, controllers, DTOs, and mappers
- expose REST endpoints for all core modules
- use PostgreSQL and Liquibase from the beginning
- add async notification infrastructure early

### Suggested technical add-ons
- OpenAPI / Swagger for backend contract visibility
- Testcontainers for integration testing with PostgreSQL
- Docker Compose for local stack
- MapStruct for DTO mapping

---

## 12. Definition of Done

A feature is done when:
- business rules are implemented in backend service layer
- REST endpoints are exposed and documented
- Angular UI is implemented and connected to the backend
- validation exists on both frontend and backend where relevant
- success and failure states are handled
- audit data is produced for critical actions
- tests cover core behavior
- the feature fits the constitution and module scope defined above

---

## 13. Open Decisions

These items should be clarified before implementation hardening:
- exact WhatsApp provider for production (`Meta Cloud API` vs `Twilio`)
- authentication identity source (`Spring Security local auth` vs `Keycloak` in a future phase)
- whether file uploads are stored in PostgreSQL, filesystem, or object storage
- whether invoicing export to Italian SDI is in MVP or phase 2
- whether technician geolocation is required in MVP

