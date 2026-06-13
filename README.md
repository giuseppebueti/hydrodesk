# HydroDesk

HydroDesk is a field service management platform for plumbing and HVAC companies.

## Prerequisites

- Java 21
- Maven 3.9+
- Node.js 20+
- Docker with Compose

## Local Development

Start PostgreSQL and Keycloak:

```powershell
docker compose up -d postgres keycloak
```

Run the backend:

```powershell
cd hydrodesk-backend
mvn -gs maven-central-settings.xml -s maven-central-settings.xml spring-boot:run
```

Run the frontend:

```powershell
cd hydrodesk-frontend
npm install
npm start
```

The frontend is configured to call the backend at `http://localhost:8080/api/v1`.
Keycloak is available at `http://localhost:8081` with bootstrap admin credentials `admin` / `admin`.

HydroDesk now uses Keycloak for authentication. Application roles remain in the backend database.

Seeded development users imported into Keycloak:

| Username | Password | Role |
| --- | --- | --- |
| `admin` | `admin123` | `ADMINISTRATOR` |
| `dispatcher` | `admin123` | `DISPATCHER` |
| `technician` | `admin123` | `TECHNICIAN` |
| `accountant` | `admin123` | `ACCOUNTANT` |

Additional technician demo users are also imported into Keycloak with password `admin123`.
