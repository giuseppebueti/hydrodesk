# Tasks: HydroDesk Platform

**Input**: Design documents from `specs/001-hydrodesk-platform/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/openapi.yaml`, `quickstart.md`
**Tests**: Included because the plan requires backend unit/integration tests, controller/contract tests, and frontend component tests for critical workflows.

**Organization**: Tasks are grouped by prioritized user story so each phase can be implemented and tested as an independent increment after the shared foundation.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel with other marked tasks in the same phase because it touches different files and has no dependency on incomplete tasks.
- **[Story]**: Maps to user stories in `specs/001-hydrodesk-platform/spec.md`.
- Every task includes an exact repository-relative file path.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the two-project application skeleton, local services, and baseline developer commands.

- [X] T001 Create Spring Boot backend Maven project with Java 21 dependencies in `hydrodesk-backend/pom.xml`
- [X] T002 Create backend application entry point in `hydrodesk-backend/src/main/java/com/hydrodesk/HydrodeskBackendApplication.java`
- [X] T003 Create Angular frontend project with Angular Material dependencies in `hydrodesk-frontend/package.json`
- [X] T004 Create frontend routing bootstrap in `hydrodesk-frontend/src/app/app.routes.ts`
- [X] T005 [P] Configure Angular Material theme and global responsive styles in `hydrodesk-frontend/src/styles.scss`
- [X] T006 [P] Configure backend application profiles and datasource placeholders in `hydrodesk-backend/src/main/resources/application.yml`
- [X] T007 Create PostgreSQL local service in `docker-compose.yml`
- [X] T008 [P] Add frontend environment API URL configuration in `hydrodesk-frontend/src/environments/environment.ts`
- [X] T009 [P] Add production frontend environment API URL configuration in `hydrodesk-frontend/src/environments/environment.prod.ts`
- [X] T010 [P] Document local startup commands and prerequisites in `README.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared backend and frontend infrastructure that MUST be complete before user story work.

**CRITICAL**: No user story should begin until this phase is complete.

- [X] T011 Configure Flyway migration support in `hydrodesk-backend/pom.xml` and `hydrodesk-backend/src/main/resources/application.yml`
- [X] T012 Create initial schema migration for all platform tables in `hydrodesk-backend/src/main/resources/db/migration/V1__init_schema.sql`
- [X] T013 [P] Create auditable JPA base entity in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/AuditableEntity.java`
- [X] T014 [P] Create common enum package for statuses and roles in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/DomainEnums.java`
- [X] T015 [P] Create structured API error response DTO in `hydrodesk-backend/src/main/java/com/hydrodesk/dto/ApiErrorResponse.java`
- [X] T016 Create global exception handler for validation, auth, and business errors in `hydrodesk-backend/src/main/java/com/hydrodesk/exception/GlobalExceptionHandler.java`
- [X] T017 [P] Create business rule exception type in `hydrodesk-backend/src/main/java/com/hydrodesk/exception/BusinessRuleException.java`
- [X] T018 Create Spring Security baseline and method security configuration in `hydrodesk-backend/src/main/java/com/hydrodesk/security/SecurityConfig.java`
- [X] T019 [P] Create JWT token service in `hydrodesk-backend/src/main/java/com/hydrodesk/security/JwtTokenService.java`
- [X] T020 [P] Create authenticated principal model in `hydrodesk-backend/src/main/java/com/hydrodesk/security/HydrodeskPrincipal.java`
- [X] T021 Create CORS configuration for frontend origin in `hydrodesk-backend/src/main/java/com/hydrodesk/config/CorsConfig.java`
- [X] T022 [P] Create MapStruct shared mapper config in `hydrodesk-backend/src/main/java/com/hydrodesk/mapper/MapperConfig.java`
- [X] T023 [P] Create audit service contract and no-op publisher in `hydrodesk-backend/src/main/java/com/hydrodesk/audit/AuditService.java`
- [X] T024 [P] Create storage service abstraction for attachments and signatures in `hydrodesk-backend/src/main/java/com/hydrodesk/service/StorageService.java`
- [X] T025 Add Testcontainers PostgreSQL integration test base in `hydrodesk-backend/src/test/java/com/hydrodesk/support/PostgresIntegrationTest.java`
- [X] T026 Create frontend core HTTP provider and auth interceptor wiring in `hydrodesk-frontend/src/app/core/http/core-http.providers.ts`
- [X] T027 [P] Create frontend API error model and error mapper in `hydrodesk-frontend/src/app/core/api/api-error.model.ts`
- [X] T028 [P] Create frontend role guard skeleton in `hydrodesk-frontend/src/app/core/auth/role.guard.ts`
- [X] T029 Create application shell with toolbar and sidenav in `hydrodesk-frontend/src/app/layout/app-shell.component.ts`
- [X] T030 [P] Create shared loading, empty, and validation state components in `hydrodesk-frontend/src/app/shared/state/state-components.ts`
- [X] T031 Add Angular test setup for Material components in `hydrodesk-frontend/src/test-setup.ts`

**Checkpoint**: Foundation ready; user stories can start in priority order or in parallel where dependencies allow.

---

## Phase 3: User Story 1 - Authenticate and Authorize Staff (Priority: P1) MVP

**Goal**: Internal users can log in and access only role-appropriate areas.

**Independent Test**: Log in as administrator and technician, verify protected navigation, verify unauthenticated access is rejected, and verify a technician cannot open administrator functions.

### Tests for User Story 1

- [X] T032 [P] [US1] Add login controller contract test in `hydrodesk-backend/src/test/java/com/hydrodesk/controller/AuthControllerTest.java`
- [X] T033 [P] [US1] Add JWT, expired session, and inactive-user tests in `hydrodesk-backend/src/test/java/com/hydrodesk/security/JwtAuthenticationTest.java`
- [X] T034 [P] [US1] Add frontend login and role guard tests in `hydrodesk-frontend/src/app/features/auth/login.component.spec.ts`

### Implementation for User Story 1

- [X] T035 [P] [US1] Create User entity with roles and active status in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/User.java`
- [X] T036 [P] [US1] Create auth request and response DTOs in `hydrodesk-backend/src/main/java/com/hydrodesk/dto/AuthDtos.java`
- [X] T037 [US1] Create user repository in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/UserRepository.java`
- [X] T038 [US1] Implement authentication service and password verification in `hydrodesk-backend/src/main/java/com/hydrodesk/service/AuthService.java`
- [X] T039 [US1] Implement login endpoint in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/AuthController.java`
- [X] T040 [US1] Add development administrator, dispatcher, technician, and accountant seed data in `hydrodesk-backend/src/main/resources/db/migration/V2__seed_users.sql`
- [X] T041 [P] [US1] Create frontend auth API service in `hydrodesk-frontend/src/app/core/auth/auth-api.service.ts`
- [X] T042 [P] [US1] Create frontend session store in `hydrodesk-frontend/src/app/core/auth/session.store.ts`
- [X] T043 [US1] Implement login screen with validation feedback in `hydrodesk-frontend/src/app/features/auth/login.component.ts`
- [X] T044 [US1] Wire protected route metadata and redirects in `hydrodesk-frontend/src/app/app.routes.ts`

**Checkpoint**: US1 is independently functional and provides the MVP security baseline.

---

## Phase 4: User Story 2 - Manage Customers and Installations (Priority: P2)

**Goal**: Office users can create, search, update, and review customers and linked installations.

**Independent Test**: Create a customer, add an installation, trigger duplicate warnings, search by known details, and view service history.

### Tests for User Story 2

- [X] T045 [P] [US2] Add customer controller contract tests in `hydrodesk-backend/src/test/java/com/hydrodesk/controller/CustomerControllerTest.java`
- [X] T046 [P] [US2] Add installation service integration tests in `hydrodesk-backend/src/test/java/com/hydrodesk/service/InstallationServiceTest.java`
- [X] T047 [P] [US2] Add frontend customer and installation form tests in `hydrodesk-frontend/src/app/features/customers/customer-pages.spec.ts`

### Implementation for User Story 2

- [X] T048 [P] [US2] Create Customer entity and customer status/type enums in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/Customer.java`
- [X] T049 [P] [US2] Create Installation entity and installation type enum in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/Installation.java`
- [X] T050 [P] [US2] Create customer and installation DTOs in `hydrodesk-backend/src/main/java/com/hydrodesk/dto/CustomerDtos.java`
- [X] T051 [P] [US2] Create customer mapper in `hydrodesk-backend/src/main/java/com/hydrodesk/mapper/CustomerMapper.java`
- [X] T052 [US2] Create customer repository with duplicate search methods in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/CustomerRepository.java`
- [X] T053 [US2] Create installation repository in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/InstallationRepository.java`
- [X] T054 [US2] Implement duplicate warning and customer history service in `hydrodesk-backend/src/main/java/com/hydrodesk/service/CustomerService.java`
- [X] T055 [US2] Implement installation registry service in `hydrodesk-backend/src/main/java/com/hydrodesk/service/InstallationService.java`
- [X] T056 [US2] Implement customer endpoints in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/CustomerController.java`
- [X] T057 [US2] Implement installation endpoints in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/InstallationController.java`
- [X] T058 [US2] Publish audit events for customer and installation changes in `hydrodesk-backend/src/main/java/com/hydrodesk/audit/AuditService.java`
- [X] T059 [P] [US2] Create frontend customer API service in `hydrodesk-frontend/src/app/features/customers/customer-api.service.ts`
- [X] T060 [P] [US2] Create frontend installation API service in `hydrodesk-frontend/src/app/features/installations/installation-api.service.ts`
- [X] T061 [US2] Implement customer list, search, form, and detail pages in `hydrodesk-frontend/src/app/features/customers/customer-pages.ts`
- [X] T062 [US2] Implement installation registry pages in `hydrodesk-frontend/src/app/features/installations/installation-pages.ts`

**Checkpoint**: US2 is independently functional for customer and installation management.

---

## Phase 5: User Story 3 - Register Service Requests (Priority: P3)

**Goal**: Dispatchers can capture routine and emergency service requests with correct status and priority.

**Independent Test**: Register an emergency leak request in under one minute and confirm RECEIVED status, highest priority, source channel, and preferred date handling.

### Tests for User Story 3

- [X] T063 [P] [US3] Add service request controller contract tests in `hydrodesk-backend/src/test/java/com/hydrodesk/controller/ServiceRequestControllerTest.java`
- [X] T064 [P] [US3] Add emergency priority and received-state service tests in `hydrodesk-backend/src/test/java/com/hydrodesk/service/ServiceRequestServiceTest.java`
- [X] T065 [P] [US3] Add frontend request intake tests in `hydrodesk-frontend/src/app/features/requests/request-intake.component.spec.ts`

### Implementation for User Story 3

- [X] T066 [P] [US3] Create ServiceRequest entity with type, priority, source, and status enums in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/ServiceRequest.java`
- [X] T067 [P] [US3] Create service request DTOs in `hydrodesk-backend/src/main/java/com/hydrodesk/dto/ServiceRequestDtos.java`
- [X] T068 [P] [US3] Create service request mapper in `hydrodesk-backend/src/main/java/com/hydrodesk/mapper/ServiceRequestMapper.java`
- [X] T069 [US3] Create service request repository in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/ServiceRequestRepository.java`
- [X] T070 [US3] Implement intake rules for received status and emergency priority in `hydrodesk-backend/src/main/java/com/hydrodesk/service/ServiceRequestService.java`
- [X] T071 [US3] Implement service request endpoints in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/ServiceRequestController.java`
- [X] T072 [US3] Publish audit events for request creation and status changes in `hydrodesk-backend/src/main/java/com/hydrodesk/audit/AuditService.java`
- [X] T073 [P] [US3] Create frontend request API service in `hydrodesk-frontend/src/app/features/requests/request-api.service.ts`
- [X] T074 [US3] Implement service request list and intake form in `hydrodesk-frontend/src/app/features/requests/request-pages.ts`

**Checkpoint**: US3 is independently functional for request intake.

---

## Phase 6: User Story 4 - Schedule and Dispatch Jobs (Priority: P4)

**Goal**: Dispatchers can schedule requests into jobs and assign or reassign active technicians.

**Independent Test**: Convert an unscheduled request into a scheduled job, assign an active technician, reject inactive technician assignment, and confirm reassignment audit history.

### Tests for User Story 4

- [X] T075 [P] [US4] Add scheduling controller contract tests in `hydrodesk-backend/src/test/java/com/hydrodesk/controller/DispatchControllerTest.java`
- [X] T076 [P] [US4] Add assignment validation tests in `hydrodesk-backend/src/test/java/com/hydrodesk/service/DispatchServiceTest.java`
- [X] T077 [P] [US4] Add frontend dispatch calendar tests in `hydrodesk-frontend/src/app/features/calendar/dispatch-calendar.component.spec.ts`

### Implementation for User Story 4

- [X] T078 [P] [US4] Create TechnicianProfile entity in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/TechnicianProfile.java`
- [X] T079 [P] [US4] Create Job entity with scheduling fields and status enum in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/Job.java`
- [X] T080 [P] [US4] Create scheduling and assignment DTOs in `hydrodesk-backend/src/main/java/com/hydrodesk/dto/DispatchDtos.java`
- [X] T081 [P] [US4] Create job mapper in `hydrodesk-backend/src/main/java/com/hydrodesk/mapper/JobMapper.java`
- [X] T082 [US4] Create job repository with calendar and unscheduled queries in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/JobRepository.java`
- [X] T083 [US4] Create technician profile repository in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/TechnicianProfileRepository.java`
- [X] T084 [US4] Implement scheduling and assignment rules in `hydrodesk-backend/src/main/java/com/hydrodesk/service/DispatchService.java`
- [X] T085 [US4] Implement request scheduling endpoint in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/DispatchController.java`
- [X] T086 [US4] Implement job list, detail, and assign endpoints in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/JobController.java`
- [X] T087 [US4] Publish audit events for scheduling and technician assignment changes in `hydrodesk-backend/src/main/java/com/hydrodesk/audit/AuditService.java`
- [X] T088 [P] [US4] Create frontend calendar API service in `hydrodesk-frontend/src/app/features/calendar/calendar-api.service.ts`
- [X] T089 [P] [US4] Create frontend job API service in `hydrodesk-frontend/src/app/features/jobs/job-api.service.ts`
- [X] T090 [US4] Implement dispatch calendar and unscheduled jobs board in `hydrodesk-frontend/src/app/features/calendar/dispatch-calendar.component.ts`
- [X] T091 [US4] Implement job detail and technician assignment page in `hydrodesk-frontend/src/app/features/jobs/job-detail.component.ts`

**Checkpoint**: US4 is independently functional for dispatching.

---

## Phase 7: User Story 5 - Execute Technician Work Orders (Priority: P5)

**Goal**: Technicians can use a mobile-ready workflow to start, document, and complete assigned jobs.

**Independent Test**: Open `/technician/my-jobs` at 375px width, start an assigned job, add notes/materials/attachments/signature metadata, and complete with notes.

### Tests for User Story 5

- [X] T092 [P] [US5] Add technician execution controller tests in `hydrodesk-backend/src/test/java/com/hydrodesk/controller/TechnicianJobControllerTest.java`
- [X] T093 [P] [US5] Add assigned-technician and completion-note service tests in `hydrodesk-backend/src/test/java/com/hydrodesk/service/JobExecutionServiceTest.java`
- [X] T094 [P] [US5] Add mobile technician worklist tests in `hydrodesk-frontend/src/app/features/technician/technician-worklist.component.spec.ts`

### Implementation for User Story 5

- [X] T095 [P] [US5] Create Attachment and Signature entities in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/JobDocumentationEntities.java`
- [X] T096 [P] [US5] Create technician execution DTOs in `hydrodesk-backend/src/main/java/com/hydrodesk/dto/TechnicianJobDtos.java`
- [X] T097 [US5] Create attachment repository in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/AttachmentRepository.java`
- [X] T098 [US5] Create signature repository in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/SignatureRepository.java`
- [X] T099 [US5] Implement technician authorization, start, documentation, and completion service in `hydrodesk-backend/src/main/java/com/hydrodesk/service/JobExecutionService.java`
- [X] T100 [US5] Implement technician job endpoints in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/TechnicianJobController.java`
- [X] T101 [US5] Publish audit events for start, documentation, signature, and completion actions in `hydrodesk-backend/src/main/java/com/hydrodesk/audit/AuditService.java`
- [X] T102 [P] [US5] Create frontend technician API service in `hydrodesk-frontend/src/app/features/technician/technician-api.service.ts`
- [X] T103 [US5] Implement mobile technician worklist, job detail, start, documentation, and completion screens in `hydrodesk-frontend/src/app/features/technician/technician-worklist.component.ts`
- [X] T104 [US5] Add 375px responsive technician layout styles in `hydrodesk-frontend/src/app/features/technician/technician-worklist.component.scss`

**Checkpoint**: US5 is independently functional for field execution.

---

## Phase 8: User Story 6 - Control Job Lifecycle and Audit Changes (Priority: P6)

**Goal**: Enforce valid job state transitions and record audit evidence for every transition.

**Independent Test**: Valid transitions succeed, invalid transitions return business errors without state changes, invoicing before completion is blocked, and every successful transition records actor/time/state.

### Tests for User Story 6

- [X] T105 [P] [US6] Add job state machine unit tests in `hydrodesk-backend/src/test/java/com/hydrodesk/service/JobLifecycleServiceTest.java`
- [X] T106 [P] [US6] Add audit event persistence tests in `hydrodesk-backend/src/test/java/com/hydrodesk/audit/AuditServiceTest.java`
- [X] T107 [P] [US6] Add frontend job status error display tests in `hydrodesk-frontend/src/app/features/jobs/job-status.component.spec.ts`

### Implementation for User Story 6

- [X] T108 [P] [US6] Create AuditEvent entity in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/AuditEvent.java`
- [X] T109 [P] [US6] Create lifecycle transition DTOs in `hydrodesk-backend/src/main/java/com/hydrodesk/dto/JobLifecycleDtos.java`
- [X] T110 [US6] Create audit event repository in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/AuditEventRepository.java`
- [X] T111 [US6] Implement job lifecycle validation and override checks in `hydrodesk-backend/src/main/java/com/hydrodesk/service/JobLifecycleService.java`
- [X] T112 [US6] Implement durable audit event writes in `hydrodesk-backend/src/main/java/com/hydrodesk/audit/AuditService.java`
- [X] T113 [US6] Add lifecycle transition endpoint support in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/JobController.java`
- [X] T114 [P] [US6] Create frontend job status service in `hydrodesk-frontend/src/app/features/jobs/job-status.service.ts`
- [X] T115 [US6] Implement lifecycle controls and business-error feedback in `hydrodesk-frontend/src/app/features/jobs/job-status.component.ts`

**Checkpoint**: US6 is independently functional for lifecycle enforcement and auditing.

---

## Phase 9: User Story 7 - Track Inventory and Materials (Priority: P7)

**Goal**: Track parts, stock thresholds, and materials consumed by jobs.

**Independent Test**: Record material usage on an in-progress job, verify stock decreases, and verify low-stock alerts show threshold breaches.

### Tests for User Story 7

- [X] T116 [P] [US7] Add inventory controller tests in `hydrodesk-backend/src/test/java/com/hydrodesk/controller/InventoryControllerTest.java`
- [X] T117 [P] [US7] Add stock allocation service tests in `hydrodesk-backend/src/test/java/com/hydrodesk/service/InventoryServiceTest.java`
- [X] T118 [P] [US7] Add frontend inventory and material usage tests in `hydrodesk-frontend/src/app/features/inventory/inventory-pages.spec.ts`

### Implementation for User Story 7

- [X] T119 [P] [US7] Create Part entity in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/Part.java`
- [X] T120 [P] [US7] Create JobMaterial entity in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/JobMaterial.java`
- [X] T121 [P] [US7] Create inventory and material usage DTOs in `hydrodesk-backend/src/main/java/com/hydrodesk/dto/InventoryDtos.java`
- [X] T122 [US7] Create part repository in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/PartRepository.java`
- [X] T123 [US7] Create job material repository in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/JobMaterialRepository.java`
- [X] T124 [US7] Implement inventory service for stock allocation and low-stock alerts in `hydrodesk-backend/src/main/java/com/hydrodesk/service/InventoryService.java`
- [X] T125 [US7] Implement inventory and job material endpoints in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/InventoryController.java`
- [X] T126 [US7] Publish audit events for stock and material usage changes in `hydrodesk-backend/src/main/java/com/hydrodesk/audit/AuditService.java`
- [X] T127 [P] [US7] Create frontend inventory API service in `hydrodesk-frontend/src/app/features/inventory/inventory-api.service.ts`
- [X] T128 [US7] Implement inventory list, low-stock alert, and job material usage UI in `hydrodesk-frontend/src/app/features/inventory/inventory-pages.ts`

**Checkpoint**: US7 is independently functional for inventory and material usage.

---

## Phase 10: User Story 8 - Create Quotes and Invoices (Priority: P8)

**Goal**: Office and accounting users can create quotes, accept proposals, invoice completed jobs, and track payment status.

**Independent Test**: Create a quote with lines and recalculated totals, accept it, create an invoice from completed work, and record payment status changes.

### Tests for User Story 8

- [ ] T129 [P] [US8] Add quote lifecycle tests in `hydrodesk-backend/src/test/java/com/hydrodesk/service/QuoteServiceTest.java`
- [ ] T130 [P] [US8] Add invoice generation and payment tests in `hydrodesk-backend/src/test/java/com/hydrodesk/service/InvoiceServiceTest.java`
- [ ] T131 [P] [US8] Add frontend quote and invoice tests in `hydrodesk-frontend/src/app/features/invoices/invoice-pages.spec.ts`

### Implementation for User Story 8

- [ ] T132 [P] [US8] Create Quote and QuoteLine entities in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/QuoteEntities.java`
- [ ] T133 [P] [US8] Create Invoice and Payment entities in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/InvoiceEntities.java`
- [ ] T134 [P] [US8] Create quote and invoice DTOs in `hydrodesk-backend/src/main/java/com/hydrodesk/dto/BillingDtos.java`
- [ ] T135 [US8] Create quote repository in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/QuoteRepository.java`
- [ ] T136 [US8] Create invoice and payment repositories in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/InvoiceRepository.java`
- [ ] T137 [US8] Implement quote total recalculation, acceptance, and conversion eligibility in `hydrodesk-backend/src/main/java/com/hydrodesk/service/QuoteService.java`
- [ ] T138 [US8] Implement invoice creation and payment status recalculation in `hydrodesk-backend/src/main/java/com/hydrodesk/service/InvoiceService.java`
- [ ] T139 [US8] Implement quote endpoints in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/QuoteController.java`
- [ ] T140 [US8] Implement invoice endpoints in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/InvoiceController.java`
- [ ] T141 [US8] Publish audit events for quote decisions, invoice issuance, and payment changes in `hydrodesk-backend/src/main/java/com/hydrodesk/audit/AuditService.java`
- [ ] T142 [P] [US8] Create frontend quote API service in `hydrodesk-frontend/src/app/features/quotes/quote-api.service.ts`
- [ ] T143 [P] [US8] Create frontend invoice API service in `hydrodesk-frontend/src/app/features/invoices/invoice-api.service.ts`
- [ ] T144 [US8] Implement quote list, detail, line editing, and accept flow in `hydrodesk-frontend/src/app/features/quotes/quote-pages.ts`
- [ ] T145 [US8] Implement invoice list, detail, create, and payment status UI in `hydrodesk-frontend/src/app/features/invoices/invoice-pages.ts`

**Checkpoint**: US8 is independently functional for quoting and invoicing.

---

## Phase 11: User Story 9 - Notify Customers on WhatsApp (Priority: P9)

**Goal**: Customer notification attempts are created for lifecycle events and provider failures remain retryable.

**Independent Test**: Trigger scheduling, start, completion, emergency, and reminder events; verify notification logs are created; simulate provider failure and confirm the business action still succeeds.

### Tests for User Story 9

- [X] T146 [P] [US9] Add notification dispatch isolation tests in `hydrodesk-backend/src/test/java/com/hydrodesk/notification/NotificationServiceTest.java`
- [X] T147 [P] [US9] Add notification controller contract tests in `hydrodesk-backend/src/test/java/com/hydrodesk/controller/NotificationControllerTest.java`
- [X] T148 [P] [US9] Add frontend notification log tests in `hydrodesk-frontend/src/app/features/admin/notification-log.component.spec.ts`

### Implementation for User Story 9

- [X] T149 [P] [US9] Create NotificationLog entity in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/NotificationLog.java`
- [X] T150 [P] [US9] Create notification DTOs in `hydrodesk-backend/src/main/java/com/hydrodesk/dto/NotificationDtos.java`
- [X] T151 [US9] Create notification log repository in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/NotificationLogRepository.java`
- [X] T152 [US9] Define WhatsApp provider port and message model in `hydrodesk-backend/src/main/java/com/hydrodesk/notification/WhatsAppNotificationProvider.java`
- [X] T153 [US9] Implement Meta Cloud API provider adapter in `hydrodesk-backend/src/main/java/com/hydrodesk/notification/MetaCloudApiWhatsAppProvider.java`
- [X] T154 [US9] Implement development stub or CallMeBot provider adapter in `hydrodesk-backend/src/main/java/com/hydrodesk/notification/DevWhatsAppProvider.java`
- [X] T155 [US9] Implement asynchronous notification dispatch and retry logging in `hydrodesk-backend/src/main/java/com/hydrodesk/notification/NotificationService.java`
- [X] T156 [US9] Publish notification events from scheduling, emergency, start, completion, and reminder flows in `hydrodesk-backend/src/main/java/com/hydrodesk/notification/NotificationEventPublisher.java`
- [X] T157 [US9] Implement notification log endpoints in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/NotificationController.java`
- [X] T158 [P] [US9] Create frontend notification API service in `hydrodesk-frontend/src/app/features/admin/notification-api.service.ts`
- [X] T159 [US9] Implement notification log administration screen in `hydrodesk-frontend/src/app/features/admin/notification-log.component.ts`

**Checkpoint**: US9 is independently functional for notification logging and retries.

---

## Phase 12: User Story 10 - View Reports and Compliance Evidence (Priority: P10)

**Goal**: Users can view operational and financial KPIs, export CSV reports, and inspect compliance evidence.

**Independent Test**: Filter dashboard by date range, export CSV, verify unpaid invoice and job counts, and open installation history with notes, attachments, signatures, and maintenance dates.

### Tests for User Story 10

- [X] T160 [P] [US10] Add report service KPI and CSV tests in `hydrodesk-backend/src/test/java/com/hydrodesk/service/ReportServiceTest.java`
- [X] T161 [P] [US10] Add report controller contract tests in `hydrodesk-backend/src/test/java/com/hydrodesk/controller/ReportControllerTest.java`
- [X] T162 [P] [US10] Add frontend dashboard and CSV export tests in `hydrodesk-frontend/src/app/features/dashboard/dashboard.component.spec.ts`

### Implementation for User Story 10

- [X] T163 [P] [US10] Create report DTOs in `hydrodesk-backend/src/main/java/com/hydrodesk/dto/ReportDtos.java`
- [X] T164 [US10] Create report repository queries for jobs, invoices, technician workload, intervention types, and compliance evidence in `hydrodesk-backend/src/main/java/com/hydrodesk/repository/ReportRepository.java`
- [X] T165 [US10] Implement date-filtered KPI and CSV report service in `hydrodesk-backend/src/main/java/com/hydrodesk/service/ReportService.java`
- [X] T166 [US10] Implement KPI and CSV report endpoints in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/ReportController.java`
- [X] T167 [US10] Implement installation compliance evidence query in `hydrodesk-backend/src/main/java/com/hydrodesk/service/InstallationService.java`
- [X] T168 [P] [US10] Create frontend report API service in `hydrodesk-frontend/src/app/features/reports/report-api.service.ts`
- [X] T169 [US10] Implement dashboard KPI cards and date filters in `hydrodesk-frontend/src/app/features/dashboard/dashboard.component.ts`
- [X] T170 [US10] Implement report CSV export UI in `hydrodesk-frontend/src/app/features/reports/report-export.component.ts`
- [X] T171 [US10] Implement installation compliance history view in `hydrodesk-frontend/src/app/features/installations/installation-history.component.ts`

**Checkpoint**: US10 is independently functional for reporting and compliance evidence.

---

## Phase 13: Polish & Cross-Cutting Concerns

**Purpose**: Hardening, documentation, contract alignment, mobile verification, and full quickstart validation.

- [ ] T172 [P] Update OpenAPI contract with final request and response schemas in `specs/001-hydrodesk-platform/contracts/openapi.yaml`
- [ ] T173 [P] Add backend OpenAPI documentation configuration in `hydrodesk-backend/src/main/java/com/hydrodesk/config/OpenApiConfig.java`
- [ ] T174 [P] Add frontend PWA manifest and service worker configuration in `hydrodesk-frontend/ngsw-config.json`
- [ ] T175 Add backend method-level role checks across controllers in `hydrodesk-backend/src/main/java/com/hydrodesk/config/MethodSecurityConfig.java`
- [ ] T176 Add frontend role-aware navigation filtering in `hydrodesk-frontend/src/app/layout/app-shell.component.ts`
- [ ] T177 Add database performance indexes for search, calendar, reports, and audit queries in `hydrodesk-backend/src/main/resources/db/migration/V6__performance_indexes.sql`
- [ ] T178 [P] Add backend architecture test for thin controllers and service-layer rule placement in `hydrodesk-backend/src/test/java/com/hydrodesk/ArchitectureTest.java`
- [ ] T179 [P] Add frontend responsive regression tests for technician screens in `hydrodesk-frontend/src/app/features/technician/technician-responsive.spec.ts`
- [ ] T180 Run backend test suite and record result in `specs/001-hydrodesk-platform/quickstart.md`
- [ ] T181 Run frontend test suite and record result in `specs/001-hydrodesk-platform/quickstart.md`
- [ ] T182 Validate full quickstart workflow and update observed results in `specs/001-hydrodesk-platform/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup and blocks all user stories.
- **User Stories (Phase 3+)**: Depend on Foundational completion.
- **Polish (Phase 13)**: Depends on all selected user stories being complete.

### User Story Dependencies

- **US1 Authentication (P1)**: Starts after Foundation; suggested MVP.
- **US2 Customers and Installations (P2)**: Starts after Foundation; uses US1 for full UI route verification.
- **US3 Service Requests (P3)**: Depends on US2 customer records for end-to-end verification.
- **US4 Scheduling and Dispatch (P4)**: Depends on US3 requests and US1 roles.
- **US5 Technician Execution (P5)**: Depends on US4 scheduled assigned jobs.
- **US6 Lifecycle and Audit (P6)**: Can start after US4 job model exists; validates and hardens US4/US5 transitions.
- **US7 Inventory (P7)**: Can start after US5 job execution model exists.
- **US8 Quotes and Invoices (P8)**: Depends on US2 customers and US6 completed-job lifecycle rules.
- **US9 WhatsApp Notifications (P9)**: Depends on lifecycle events from US3, US4, US5, and US8.
- **US10 Reports and Compliance (P10)**: Depends on transactional data from US2 through US9 for meaningful verification.

### Within Each User Story

- Tests first; verify failing behavior before implementation where practical.
- Entities and DTOs before repositories.
- Repositories before services.
- Services before controllers.
- Backend API services before frontend pages.
- Audit and structured failure behavior before checkpoint sign-off.

### Parallel Opportunities

- Setup tasks T005, T006, T008, T009, and T010 can run in parallel.
- Foundation tasks T013, T014, T015, T017, T019, T020, T022, T023, T024, T027, T028, T030, and T031 can run in parallel.
- Test tasks in each user story are parallelizable.
- Entity, DTO, mapper, and frontend API service tasks marked `[P]` within a story can run in parallel.
- US7 inventory and parts of US8 billing can proceed in parallel after the job foundation is stable.
- US9 notification adapter work can proceed in parallel with event-publisher integration once NotificationLog is defined.

---

## Parallel Execution Examples

### User Story 1

```text
Task: "T032 [P] [US1] Add login controller contract test in hydrodesk-backend/src/test/java/com/hydrodesk/controller/AuthControllerTest.java"
Task: "T033 [P] [US1] Add JWT, expired session, and inactive-user tests in hydrodesk-backend/src/test/java/com/hydrodesk/security/JwtAuthenticationTest.java"
Task: "T034 [P] [US1] Add frontend login and role guard tests in hydrodesk-frontend/src/app/features/auth/login.component.spec.ts"
Task: "T035 [P] [US1] Create User entity with roles and active status in hydrodesk-backend/src/main/java/com/hydrodesk/entity/User.java"
Task: "T036 [P] [US1] Create auth request and response DTOs in hydrodesk-backend/src/main/java/com/hydrodesk/dto/AuthDtos.java"
```

### User Story 4

```text
Task: "T078 [P] [US4] Create TechnicianProfile entity in hydrodesk-backend/src/main/java/com/hydrodesk/entity/TechnicianProfile.java"
Task: "T079 [P] [US4] Create Job entity with scheduling fields and status enum in hydrodesk-backend/src/main/java/com/hydrodesk/entity/Job.java"
Task: "T080 [P] [US4] Create scheduling and assignment DTOs in hydrodesk-backend/src/main/java/com/hydrodesk/dto/DispatchDtos.java"
Task: "T088 [P] [US4] Create frontend calendar API service in hydrodesk-frontend/src/app/features/calendar/calendar-api.service.ts"
Task: "T089 [P] [US4] Create frontend job API service in hydrodesk-frontend/src/app/features/jobs/job-api.service.ts"
```

### User Story 9

```text
Task: "T146 [P] [US9] Add notification dispatch isolation tests in hydrodesk-backend/src/test/java/com/hydrodesk/notification/NotificationServiceTest.java"
Task: "T147 [P] [US9] Add notification controller contract tests in hydrodesk-backend/src/test/java/com/hydrodesk/controller/NotificationControllerTest.java"
Task: "T148 [P] [US9] Add frontend notification log tests in hydrodesk-frontend/src/app/features/admin/notification-log.component.spec.ts"
Task: "T149 [P] [US9] Create NotificationLog entity in hydrodesk-backend/src/main/java/com/hydrodesk/entity/NotificationLog.java"
Task: "T150 [P] [US9] Create notification DTOs in hydrodesk-backend/src/main/java/com/hydrodesk/dto/NotificationDtos.java"
```

---

## Implementation Strategy

### MVP First

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational infrastructure.
3. Complete Phase 3: US1 authentication and authorization.
4. Stop and validate login, JWT session handling, protected navigation, and role denial.

### Operational Increment

1. Add US2 customer and installation registry.
2. Add US3 service request intake.
3. Add US4 scheduling and dispatch.
4. Add US5 technician execution.
5. Add US6 lifecycle/audit hardening.
6. Add US7 inventory, US8 billing, US9 notifications, and US10 reporting.

### Parallel Team Strategy

After Phase 2:

- Backend domain team: entities, repositories, lifecycle, inventory, billing, audit.
- Backend API team: DTOs, controllers, contract tests, OpenAPI alignment.
- Frontend team: Material pages, role guards, dispatch UI, technician mobile UI, dashboard.
- Integration team: notification adapters, quickstart validation, end-to-end workflow checks.

---

## Notes

- `[P]` tasks are safe parallel work only when the listed file paths do not overlap.
- Story labels map to user stories in `specs/001-hydrodesk-platform/spec.md`.
- Use `specs/001-hydrodesk-platform/contracts/openapi.yaml` as the initial API source.
- Use `specs/001-hydrodesk-platform/quickstart.md` as the final end-to-end validation checklist.
- Commit after each completed phase or coherent task group when using the optional git commit hook.

---

## Phase 14: Adjustment Pack - Tabelle Paginazione e Team Tecnici

**Purpose**: Apply mandatory adjustments requested after initial US4 delivery.

- [X] T183 [P] Add generic paged response DTO and backend pagination mapping in `hydrodesk-backend/src/main/java/com/hydrodesk/dto/PagedResponse.java`
- [X] T184 [P] Add paginated customer list endpoint and service/repository support in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/CustomerController.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/service/CustomerService.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/repository/CustomerRepository.java`
- [X] T185 [P] Add paginated installation list endpoint and service/repository support in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/InstallationController.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/service/InstallationService.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/repository/InstallationRepository.java`
- [X] T186 [P] Add paginated service request list endpoint and service/repository support in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/ServiceRequestController.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/service/ServiceRequestService.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/repository/ServiceRequestRepository.java`
- [X] T187 Add paginated users endpoint for admin area in `hydrodesk-backend/src/main/java/com/hydrodesk/controller/UserController.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/service/UserService.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/repository/UserRepository.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/dto/UserDtos.java`
- [X] T188 Add technician seniority enum and persistence field in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/DomainEnums.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/entity/TechnicianProfile.java`, `hydrodesk-backend/src/main/resources/db/migration/V8__technician_seniority_and_job_team.sql`
- [X] T189 Replace single-technician job assignment with technician-set assignment (min 1) in `hydrodesk-backend/src/main/java/com/hydrodesk/entity/Job.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/dto/DispatchDtos.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/mapper/JobMapper.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/service/DispatchService.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/controller/DispatchController.java`, `hydrodesk-backend/src/main/java/com/hydrodesk/controller/JobController.java`
- [X] T190 [P] Convert customers page list to tabular paginated view in `hydrodesk-frontend/src/app/features/customers/customer-pages.ts`, `hydrodesk-frontend/src/app/features/customers/customer-api.service.ts`
- [X] T191 [P] Convert installations page list to tabular paginated view in `hydrodesk-frontend/src/app/features/installations/installation-pages.ts`, `hydrodesk-frontend/src/app/features/installations/installation-api.service.ts`
- [X] T192 [P] Convert service requests page list to tabular paginated view in `hydrodesk-frontend/src/app/features/requests/request-pages.ts`, `hydrodesk-frontend/src/app/features/requests/request-api.service.ts`
- [X] T193 [P] Implement users table page with pagination and route wiring in `hydrodesk-frontend/src/app/features/admin/user-pages.ts`, `hydrodesk-frontend/src/app/features/admin/user-api.service.ts`, `hydrodesk-frontend/src/app/app.routes.ts`
- [X] T194 Update dispatch/calendar and job detail UI for technician-set assignment and seniority display in `hydrodesk-frontend/src/app/features/calendar/dispatch-calendar.component.ts`, `hydrodesk-frontend/src/app/features/jobs/job-detail.component.ts`, `hydrodesk-frontend/src/app/features/jobs/job-api.service.ts`
