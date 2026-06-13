# Data Model: HydroDesk Platform

## Entity Overview

### User

- **Fields**: id, username, passwordHash, displayName, email, phone, roles, active, createdAt, updatedAt
- **Relationships**: may have one TechnicianProfile; may author AuditEvents
- **Validation**: username and email unique; inactive users cannot authenticate

### TechnicianProfile

- **Fields**: id, userId, skills, serviceAreas, active, dailyCapacity
- **Relationships**: belongs to User; can be assigned to Jobs
- **Validation**: inactive technicians cannot receive new assignments

### Customer

- **Fields**: id, type, fullName, companyName, taxCode, vatNumber, phone, whatsappPhone, email, address, notes, status, createdAt, updatedAt
- **Relationships**: has many Installations, ServiceRequests, Jobs through requests, Quotes, Invoices, NotificationLogs
- **Validation**: fullName or companyName required; at least one phone required; duplicate warning by phone, taxCode, or vatNumber

### Installation

- **Fields**: id, customerId, type, brand, model, serialNumber, installDate, nextServiceDate, location, notes, status
- **Relationships**: belongs to Customer; may be referenced by ServiceRequests, Jobs, Attachments
- **Validation**: customer required; nextServiceDate editable and reportable

### ServiceRequest

- **Fields**: id, customerId, installationId, location, type, priority, description, sourceChannel, preferredAppointmentAt, status, createdAt, createdBy
- **Relationships**: belongs to Customer; may belong to Installation; may produce one or more Jobs
- **Validation**: customer, location, type, priority, sourceChannel, and description required; emergency requests default to highest priority; starts as RECEIVED

### Job

- **Fields**: id, serviceRequestId, quoteId, installationId, technicianId, scheduledStart, scheduledEnd, startedAt, completedAt, status, completionNotes, internalNotes, createdAt, updatedAt
- **Relationships**: belongs to ServiceRequest or Quote; may belong to Installation; assigned to TechnicianProfile; has many JobMaterials, Attachments, Signatures, NotificationLogs, AuditEvents
- **Validation**: cannot assign inactive technician; completion requires notes; invoicing requires completed status unless override permission exists

### Part

- **Fields**: id, sku, name, description, stockQuantity, minStockThreshold, unitCost, active
- **Relationships**: referenced by JobMaterials and QuoteLines
- **Validation**: SKU unique; stock and threshold cannot be negative; inactive parts hidden by default for new usage

### JobMaterial

- **Fields**: id, jobId, partId, quantity, unitCostSnapshot, createdAt, createdBy
- **Relationships**: belongs to Job and Part
- **Validation**: quantity greater than zero; usage allowed only for in-progress or completed jobs

### Quote

- **Fields**: id, customerId, serviceRequestId, jobId, status, subtotal, taxAmount, totalAmount, sentAt, acceptedAt, expiresAt, createdAt
- **Relationships**: belongs to Customer; may belong to ServiceRequest or Job; has many QuoteLines; may link to Invoice
- **Validation**: totals derived from lines; accepted quotes become eligible for scheduling

### QuoteLine

- **Fields**: id, quoteId, partId, description, quantity, unitPrice, taxRate, lineTotal
- **Relationships**: belongs to Quote; may reference Part
- **Validation**: description required; quantity and unitPrice non-negative

### Invoice

- **Fields**: id, customerId, jobId, quoteId, invoiceNumber, issueDate, dueDate, amount, paymentStatus, exportStatus, createdAt
- **Relationships**: belongs to Customer and Job; may link to Quote; has many Payments
- **Validation**: invoiceNumber unique once issued; completed job required unless override permission exists

### Payment

- **Fields**: id, invoiceId, amount, paidAt, method, reference
- **Relationships**: belongs to Invoice
- **Validation**: amount greater than zero; invoice payment status recalculated from payments and due date

### Attachment

- **Fields**: id, jobId, installationId, type, fileName, contentType, sizeBytes, storageKey, uploadedBy, uploadedAt
- **Relationships**: may belong to Job or Installation
- **Validation**: storageKey required; allowed types include photo and document

### Signature

- **Fields**: id, jobId, signerName, capturedAt, storageKey
- **Relationships**: belongs to Job
- **Validation**: signerName and storageKey required when signature is captured

### NotificationLog

- **Fields**: id, jobId, customerId, channel, eventType, recipientPhone, payloadSummary, provider, status, attemptCount, lastAttemptAt, errorMessage
- **Relationships**: may belong to Job and Customer
- **Validation**: recipientPhone, eventType, channel, and status required; failed attempts retryable

### AuditEvent

- **Fields**: id, actorUserId, entityType, entityId, action, beforeState, afterState, createdAt, correlationId
- **Relationships**: actor may be User; references audited entity by type and id
- **Validation**: action, entityType, entityId, and createdAt required

## State Transitions

### ServiceRequest

```text
RECEIVED -> SCHEDULED
RECEIVED -> ON_HOLD
RECEIVED -> CANCELLED
SCHEDULED -> ON_HOLD
SCHEDULED -> CANCELLED
ON_HOLD -> RECEIVED
```

### Job

```text
RECEIVED -> SCHEDULED
SCHEDULED -> IN_PROGRESS
IN_PROGRESS -> COMPLETED
COMPLETED -> INVOICED
RECEIVED|SCHEDULED|IN_PROGRESS -> ON_HOLD
ON_HOLD -> SCHEDULED
RECEIVED|SCHEDULED|ON_HOLD -> CANCELLED
```

Bypass transitions require explicit override permission and always create AuditEvent records.

### Quote

```text
DRAFT -> SENT
SENT -> ACCEPTED
SENT -> REJECTED
SENT -> EXPIRED
ACCEPTED -> CONVERTED
```

### Invoice Payment

```text
PENDING -> PARTIALLY_PAID
PENDING|PARTIALLY_PAID -> PAID
PENDING|PARTIALLY_PAID -> OVERDUE
OVERDUE -> PARTIALLY_PAID
OVERDUE|PARTIALLY_PAID -> PAID
```
