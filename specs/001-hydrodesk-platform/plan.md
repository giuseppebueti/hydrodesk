# Implementation Plan: HydroDesk Platform

**Branch**: `001-hydrodesk-platform` | **Date**: 2026-05-29 | **Spec**: `specs/001-hydrodesk-platform/spec.md`

**Input**: Feature specification from `specs/001-hydrodesk-platform/spec.md`

## Summary

Build HydroDesk as a two-application field service management platform for plumbing and HVAC companies. The implementation uses a Spring Boot backend for service-layer domain rules, persistence, audit, notifications, and REST APIs, plus an Angular Material frontend for office workflows and a mobile-ready technician experience.

## Technical Context

**Language/Version**: Java 21 for backend; TypeScript with Angular 18+ for frontend

**Primary Dependencies**: Spring Boot 3.x, Spring Web, Spring Security, Spring Data JPA, Bean Validation, Flyway, MapStruct, PostgreSQL JDBC, Angular Material, Angular CDK, Angular Router, Angular HTTP Client, Angular PWA/service worker

**Storage**: PostgreSQL for transactional data; Flyway for schema migrations; file and signature binary storage via a storage abstraction with metadata persisted in PostgreSQL

**Testing**: JUnit 5, Mockito, Spring Boot Test, Testcontainers PostgreSQL, Angular TestBed, Angular Testing Library, API contract/controller tests

**Target Platform**: Docker Compose local stack; independently deployable backend and frontend; mobile browser/PWA support for field technicians

**Project Type**: Web application with separate frontend and backend projects

**Performance Goals**: Emergency request intake under 1 minute; office search under 30 seconds with known details; dashboard and CSV export workflow under 2 minutes; mobile technician workflow usable at 375px width

**Constraints**: Single-company v1 deployment; no native mobile app in v1; notifications never block business transactions; all schema changes through Flyway; API contracts versioned under `/api/v1`; critical operations audited; all registry list endpoints paginated by default; jobs require at least one assigned technician; technician seniority uses `JUNIOR/SENIOR/EXPERT/PRINCIPAL`

**Scale/Scope**: MVP covers authentication, customer and installation CRM, request intake, scheduling, job execution, lifecycle enforcement, inventory, quotes, invoices, WhatsApp notifications, reporting, and compliance evidence

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| Domain rules live in backend service layer | PASS | Job transitions, assignment, invoicing eligibility, stock allocation, notifications, and audit rules are backend service responsibilities. |
| Explicit architecture and configuration | PASS | Plan uses constitution-defined `hydrodesk-frontend` and `hydrodesk-backend` boundaries with explicit profiles, security, provider, and persistence configuration. |
| Mobile technician workflow is first class | PASS | Technician worklist, job detail, documentation, signature, and completion flows are required at 375px width. |
| Notifications never block business transactions | PASS | WhatsApp dispatch is asynchronous through provider adapters and logs retryable failures. |
| Versioned data and API contracts | PASS | PostgreSQL changes use Flyway and REST contracts are documented under `/api/v1`. |
| Graceful failure and auditable operations | PASS | Structured errors, validation feedback, notification failure isolation, and audit events are included in design. |

No constitution violations are introduced.

## Project Structure

### Documentation (this feature)

```text
specs/001-hydrodesk-platform/
|-- plan.md
|-- spec.md
|-- research.md
|-- data-model.md
|-- quickstart.md
|-- contracts/
|   `-- openapi.yaml
|-- checklists/
|   `-- requirements.md
`-- tasks.md              # Created later by /speckit-tasks
```

### Source Code (repository root)

```text
hydrodesk-frontend/
|-- src/
|   |-- app/
|   |   |-- core/
|   |   |-- shared/
|   |   |-- layout/
|   |   `-- features/
|   |       |-- auth/
|   |       |-- dashboard/
|   |       |-- customers/
|   |       |-- installations/
|   |       |-- requests/
|   |       |-- jobs/
|   |       |-- calendar/
|   |       |-- technician/
|   |       |-- inventory/
|   |       |-- quotes/
|   |       |-- invoices/
|   |       |-- reports/
|   |       `-- admin/
|   |-- assets/
|   `-- environments/
|-- angular.json
`-- package.json

hydrodesk-backend/
|-- src/
|   |-- main/
|   |   |-- java/com/hydrodesk/
|   |   |   |-- audit/
|   |   |   |-- config/
|   |   |   |-- controller/
|   |   |   |-- dto/
|   |   |   |-- entity/
|   |   |   |-- exception/
|   |   |   |-- mapper/
|   |   |   |-- notification/
|   |   |   |-- repository/
|   |   |   |-- security/
|   |   |   `-- service/
|   |   `-- resources/
|   |       |-- application.yml
|   |       `-- db/migration/
|   `-- test/
|-- pom.xml
`-- Dockerfile

docker-compose.yml
README.md
```

**Structure Decision**: Use the constitution-defined two-project layout. The backend owns business rules, persistence, contracts, audit, and integrations. The frontend owns role-aware office workflows and mobile technician UX.

## Phase 0 Research Summary

Research decisions are documented in `specs/001-hydrodesk-platform/research.md`. All planning decisions are resolved:

- Authentication uses local Spring Security JWT for v1; external IdP is deferred.
- Production WhatsApp provider is Meta Cloud API; development uses a stub or CallMeBot adapter.
- Attachments and signatures persist metadata in PostgreSQL and route binary data through a storage abstraction.
- Italian electronic invoice export is deferred while invoice data remains extensible.
- Technician geolocation is out of MVP scope.
- API contracts use OpenAPI under `/api/v1`; schema changes use Flyway.

## Phase 1 Design Summary

Design artifacts:

- `specs/001-hydrodesk-platform/data-model.md` defines entities, relationships, validation rules, and state transitions.
- `specs/001-hydrodesk-platform/contracts/openapi.yaml` defines the REST API surface.
- `specs/001-hydrodesk-platform/quickstart.md` defines local setup and verification flow.

## Constitution Check - Post Design

| Principle | Status | Notes |
|-----------|--------|-------|
| Domain rules live in backend service layer | PASS | State machines, inventory, billing, notification triggers, and audit are modeled as services and entities. |
| Explicit architecture and configuration | PASS | Source layout, profiles, providers, migration paths, and route areas are documented. |
| Mobile technician workflow is first class | PASS | Quickstart includes mobile-width technician validation. |
| Notifications never block business transactions | PASS | NotificationLog and provider adapter contracts support async retryable dispatch. |
| Versioned data and API contracts | PASS | Data model and OpenAPI are generated as first-class artifacts. |
| Graceful failure and auditable operations | PASS | AuditEvent, structured errors, and failure isolation are included. |

No post-design violations require complexity tracking.

## Addendum - Registro e Dispatch

- Customer, installation, user, and service request endpoints expose server-side pagination and are consumed by tabular UI pages.
- Dispatch model uses a technician set per job (minimum one technician) instead of single-technician assignment.
- Technician profiles include explicit seniority classification (`JUNIOR`, `SENIOR`, `EXPERT`, `PRINCIPAL`) for planning and filtering.

## Complexity Tracking

No constitution violations.
