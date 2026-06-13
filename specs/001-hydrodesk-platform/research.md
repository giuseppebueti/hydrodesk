# Research: HydroDesk Platform

## Authentication Identity Source

**Decision**: Use local username/password authentication with JWT access tokens for v1.

**Rationale**: The feature targets a single-company deployment and needs role-based access for internal staff. Local JWT authentication satisfies the MVP without the operational overhead of an external identity provider.

**Alternatives considered**: Keycloak or another external IdP was considered for future enterprise SSO needs, but it is deferred until multi-company or SSO requirements exist.

## WhatsApp Provider

**Decision**: Use Meta Cloud API for production and a stub or CallMeBot adapter for development and CI.

**Rationale**: Meta Cloud API is the official production path for WhatsApp Business messaging. A development adapter keeps local setup and automated tests independent from provider approval and network availability.

**Alternatives considered**: Twilio WhatsApp API was considered for onboarding speed, but it adds an intermediary and cost layer. CallMeBot alone is only suitable for development.

## Notification Reliability Pattern

**Decision**: Dispatch notification attempts asynchronously and persist every attempt in `NotificationLog`.

**Rationale**: Customer messaging cannot roll back service request, job, quote, invoice, or payment transactions. Logs provide retry, support, and audit evidence.

**Alternatives considered**: Synchronous sends inside request processing were rejected because provider failures would degrade core operations.

## Attachment and Signature Storage

**Decision**: Store attachment and signature metadata in PostgreSQL and route binary content through a storage abstraction.

**Rationale**: Job photos and customer signatures need stable domain references and later migration flexibility. A storage abstraction allows filesystem storage for MVP and object storage later without changing job workflow contracts.

**Alternatives considered**: Storing binary content directly in PostgreSQL was rejected for growth and backup concerns. Hard-coded filesystem paths were rejected because they limit future deployment choices.

## Italian Electronic Invoice Export

**Decision**: Defer Italian electronic invoicing export beyond MVP while keeping invoice fields extensible for export status and identifiers.

**Rationale**: MVP value depends on invoice creation and payment tracking. SDI export introduces regulatory format and integration complexity that should be isolated after core billing is stable.

**Alternatives considered**: Implementing SDI in MVP was rejected because it expands scope without being necessary for the first closed job-to-invoice loop.

## Technician Geolocation

**Decision**: Do not include technician geolocation in MVP.

**Rationale**: The primary field workflow requires assigned job visibility, documentation, material usage, signatures, and completion. Geolocation adds privacy and permission complexity not required by the current user scenarios.

**Alternatives considered**: Arrival coordinates and live tracking were deferred until a concrete operational and privacy requirement exists.

## Reporting Scope

**Decision**: Provide date-filtered operational and financial KPIs plus CSV export.

**Rationale**: The specification requires management visibility and exportable data. CSV is sufficient for MVP and avoids coupling reports to a specific accounting suite.

**Alternatives considered**: Rich BI dashboards and ERP exports were deferred because they depend on later integration decisions.

## Frontend Delivery Pattern

**Decision**: Use feature-oriented Angular areas with Material components, guarded routes, typed DTO models, and mobile verification for technician flows.

**Rationale**: This matches the constitution's frontend boundary and keeps each role workflow independently navigable and testable.

**Alternatives considered**: A single large module or desktop-only interface was rejected because it would weaken maintainability and field usability.

## Backend Delivery Pattern

**Decision**: Use layered Spring Boot packages with DTO validation, service-layer business rules, JPA repositories, MapStruct mapping, Flyway migrations, and Testcontainers-backed integration tests.

**Rationale**: The platform has explicit state transitions, audit obligations, and transactional relationships. Layered services keep those rules testable and enforceable.

**Alternatives considered**: Exposing JPA entities directly through controllers was rejected because it leaks persistence details and weakens API stability.
