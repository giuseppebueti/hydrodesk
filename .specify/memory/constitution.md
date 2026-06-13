<!--
Sync Impact Report
Version change: N/A -> 1.0.0
Modified principles:
- Informal "Domain first" -> I. Domain Rules Live in the Backend Service Layer
- Informal "Explicit over implicit" -> II. Explicit Architecture and Configuration
- Informal "Mobile is a first-class citizen" -> III. Mobile Technician Workflow Is First Class
- Informal "Notifications are asynchronous" -> IV. Notifications Never Block Business Transactions
- Informal "Schema changes are versioned" -> V. Versioned Data and API Contracts
- Informal "Fail gracefully" -> VI. Graceful Failure and Auditable Operations
Added sections:
- Core Principles
- Product Scope and Technology Constraints
- Delivery Workflow and Quality Gates
- Governance
Removed sections:
- None; prior product vision, scope, architecture, and deferred decisions were consolidated.
Templates requiring updates:
- updated .specify/templates/plan-template.md
- updated .specify/templates/spec-template.md
- updated .specify/templates/tasks-template.md
- n/a .specify/templates/commands/*.md (directory not present)
Follow-up TODOs:
- None
-->

# HydroDesk Constitution

## Core Principles

### I. Domain Rules Live in the Backend Service Layer

HydroDesk MUST model plumbing and HVAC operations explicitly in the backend domain
and service layers. Job lifecycle rules, scheduling constraints, invoice eligibility,
inventory allocation, audit requirements, and notification trigger rules MUST NOT be
implemented only in controllers, frontend components, or database side effects.
Controllers MUST stay thin and translate validated requests into service calls. DTOs
MUST be separate from JPA entities so API contracts can evolve without leaking
persistence details.

Rationale: HydroDesk manages regulated operational workflows. Business correctness
depends on one enforceable source of truth that can be tested independently from UI
screens and transport details.

### II. Explicit Architecture and Configuration

HydroDesk MUST use the repository structure, technologies, and deployable boundaries
defined by this constitution: `hydrodesk-frontend` for Angular and
`hydrodesk-backend` for Spring Boot. Security rules, CORS, profiles, notification
provider selection, persistence configuration, API versioning, and external
integration settings MUST be declared in code or configuration files. Hidden defaults,
manual environment assumptions, and undocumented provider behavior are not acceptable
for production paths.

Rationale: The platform coordinates office staff, technicians, customers, and
accounting workflows. Explicit configuration reduces deployment surprises and keeps
operational behavior reviewable.

### III. Mobile Technician Workflow Is First Class

Every user-facing feature that affects field execution MUST be verified at mobile
browser width, with 375px as the minimum design checkpoint. Technician flows MUST be
usable through the responsive Angular/PWA frontend before any native mobile approach
is considered. Desktop dispatcher screens MAY be denser, but they MUST NOT break the
mobile work-order, start, documentation, completion, or signature workflows.

Rationale: Technicians are primary users in the field. A feature that works only for
desktop back-office users is incomplete when it affects job execution.

### IV. Notifications Never Block Business Transactions

WhatsApp and other outbound notifications MUST be dispatched asynchronously through a
replaceable provider adapter. Notification failures MUST NOT roll back successful
customer, request, scheduling, job, or invoice transactions. Every attempt MUST create
a `NotificationLog` entry with recipient, event type, provider, payload summary,
status, attempt count, timestamp, and error details when available. Failed sends MUST
be retryable.

Rationale: Customer communication is important, but field operations and invoicing
must remain reliable when an external messaging provider is unavailable.

### V. Versioned Data and API Contracts

All database schema changes MUST be delivered through Liquibase changesets. Manual
DDL is prohibited outside disposable local experiments. REST APIs MUST be exposed
under `/api/v1` until a deliberate version change is planned. Public request and
response contracts MUST be captured in OpenAPI or equivalent contract artifacts when
endpoints are added or changed. Contract and migration changes MUST be reviewed with
the feature plan and tasks.

Rationale: HydroDesk stores operational, billing, and compliance data. Versioned
database and API changes make upgrades auditable and reduce regression risk.

### VI. Graceful Failure and Auditable Operations

Critical operations MUST produce audit evidence, including login attempts, master data
changes, job status transitions, technician assignment changes, quote decisions,
invoice issuance, payment changes, and notification outcomes. User-facing failures
MUST return structured API errors and actionable UI feedback. The system MUST degrade
gracefully for non-critical integrations such as WhatsApp while preserving the primary
transaction state.

Rationale: Plumbing companies need traceability for service history, compliance, and
customer disputes. Graceful failure keeps operations moving while preserving evidence
for later review.

## Product Scope and Technology Constraints

HydroDesk is a full-stack field service management platform for plumbing and HVAC
companies. It replaces fragmented paper, spreadsheet, and chat workflows with one
system for customer intake, installation history, dispatch, job execution, invoicing,
notifications, reporting, and compliance evidence.

The product is composed of two independently deployable projects in one repository:

| Project | Path | Required technology                                                    |
|---|---|------------------------------------------------------------------------|
| Frontend | `hydrodesk-frontend` | Angular 21+, TypeScript, Angular Material, Angular CDK                 |
| Backend | `hydrodesk-backend` | Java 21, Spring Boot 3.x, Spring Web, Spring Security, Spring Data JPA |

PostgreSQL is the primary transactional database. Liquibase is the mandatory database
migration tool. Local development MUST be possible through Docker Compose. The v1
deployment target is a single-company installation; multi-tenancy, native mobile apps,
IoT telemetry, Kubernetes deployment, and full ERP accounting integration are deferred.

In-scope v1 capabilities:

- Customer and installation CRM
- Service request intake and classification
- Scheduling, dispatching, and technician assignment
- Job lifecycle tracking from `RECEIVED` to `INVOICED`
- Mobile-ready technician work-order execution
- Inventory and material usage
- Quote and invoice basics
- WhatsApp notification dispatch and logging
- KPI reporting, compliance evidence, and audit history

## Delivery Workflow and Quality Gates

Feature specifications MUST define prioritized, independently testable user stories.
Implementation plans MUST document the selected structure, technical context,
constitution check, complexity justifications, and generated design artifacts.
Task lists MUST be dependency ordered by setup, foundation, user story, and polish
phases, with exact file paths for each task.

Testing expectations:

- Backend business rules MUST have unit or integration tests.
- REST endpoints that change public behavior MUST have contract or controller tests.
- PostgreSQL integration behavior SHOULD use Testcontainers.
- Frontend forms, guards, and critical user workflows MUST have component or route
  tests where practical.
- Technician-facing UI changes MUST include mobile-width verification.

Quality gates before implementation completion:

- No unresolved constitution violations in `plan.md`.
- No manual database changes outside Liquibase.
- No blocking notification calls in HTTP request/response flows.
- No unaudited critical operations.
- Quickstart verification updated when commands or setup change.

## Governance

This constitution is the highest-level project guidance for HydroDesk product and
engineering decisions. Feature specs, plans, task lists, runtime guidance, and code
reviews MUST check their work against the principles in this document.

Amendments require:

1. A documented Sync Impact Report at the top of this file.
2. A semantic version bump with rationale.
3. Review of dependent templates under `.specify/templates/`.
4. Updates to runtime guidance such as `AGENTS.md`, `README.md`, and quickstart files
   when changed principles affect implementation behavior.

Versioning policy:

- MAJOR: backward-incompatible governance changes, principle removals, or redefined
  product architecture boundaries.
- MINOR: new principles, new mandatory sections, or materially expanded governance.
- PATCH: wording clarifications, typo fixes, or non-semantic refinements.

Compliance review:

- Every feature plan MUST include a Constitution Check before research and after
  design.
- Every task list MUST include work needed to satisfy relevant principles.
- Any approved exception MUST be recorded in the plan Complexity Tracking section
  with the simpler alternative that was rejected.

**Version**: 1.0.0 | **Ratified**: 2026-05-29 | **Last Amended**: 2026-05-29
