# Quickstart: HydroDesk Platform

## Prerequisites

- Java 21
- Node.js 20+
- Angular CLI compatible with Angular 18+
- Docker Desktop or Docker Engine with Compose
- Maven 3.9+

## Local Setup

1. Start PostgreSQL:

   ```powershell
   docker compose up -d postgres
   ```

2. Run the backend:

   ```powershell
   cd hydrodesk-backend
   ./mvnw spring-boot:run
   ```

3. Run the frontend:

   ```powershell
   cd hydrodesk-frontend
   npm install
   npm start
   ```

4. Open the frontend:

   ```text
   http://localhost:4200
   ```

## Verification Flow

Seeded development users all use password `admin123`.

| Username | Role |
| --- | --- |
| `admin` | `ADMINISTRATOR` |
| `dispatcher` | `DISPATCHER` |
| `technician` | `TECHNICIAN` |
| `accountant` | `ACCOUNTANT` |

1. Log in as `admin` and confirm role-restricted navigation.
2. Log in as `technician` and confirm administration routes are denied.
3. Create a customer and installation.
4. Register an emergency service request and confirm highest priority plus RECEIVED status.
5. Schedule the request into a job and assign an active technician.
6. Open the technician route at 375px width and start the assigned job.
7. Add material usage, photo metadata, optional signature evidence, and completion notes.
8. Complete the job and confirm the lifecycle transition is audited.
9. Create a quote, accept it, and verify it can become schedulable work.
10. Create an invoice from a completed job and record payment status.
11. Trigger appointment/start/completion notifications and confirm failed sends remain retryable without rolling back business actions.
12. Open the dashboard, filter by date range, and export CSV report data.
13. Open installation history and confirm notes, attachments, signatures, and maintenance dates are available as compliance evidence.

## Test Commands

Backend:

```powershell
cd hydrodesk-backend
./mvnw test
```

Frontend:

```powershell
cd hydrodesk-frontend
npm test
```

Contract review:

```powershell
Get-Content ..\specs\001-hydrodesk-platform\contracts\openapi.yaml
```

## Implementation Notes

- Add every persistent schema change through Flyway.
- Keep controllers thin and enforce domain rules in backend services.
- Keep notification providers behind replaceable adapters selected by profile/configuration.
- Use structured API errors and preserve primary transaction state on recoverable failures.
- Validate technician-facing screens at 375px width before considering related work complete.
