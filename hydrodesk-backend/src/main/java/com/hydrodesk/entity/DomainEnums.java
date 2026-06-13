package com.hydrodesk.entity;

public final class DomainEnums {
    private DomainEnums() {
    }

    public enum Role {
        ADMINISTRATOR,
        DISPATCHER,
        TECHNICIAN,
        ACCOUNTANT
    }

    public enum CustomerType {
        RESIDENTIAL,
        BUSINESS
    }

    public enum CustomerStatus {
        ACTIVE,
        INACTIVE
    }

    public enum InstallationType {
        PLUMBING,
        HEATING,
        COOLING,
        WATER_HEATER,
        OTHER
    }

    public enum InstallationStatus {
        ACTIVE,
        INACTIVE,
        DECOMMISSIONED
    }

    public enum ServiceRequestType {
        MAINTENANCE,
        REPAIR,
        INSTALLATION,
        RENOVATION,
        EMERGENCY
    }

    public enum ServiceRequestPriority {
        LOW,
        NORMAL,
        HIGH,
        EMERGENCY
    }

    public enum ServiceRequestSourceChannel {
        PHONE,
        OFFICE,
        WEB,
        WHATSAPP
    }

    public enum ServiceRequestStatus {
        RECEIVED,
        SURVEY_DONE,
        QUOTE_SENT,
        QUOTE_ACCEPTED,
        TO_SCHEDULE,
        SCHEDULED,
        IN_PROGRESS,
        COMPLETED,
        PARTIALLY_PAID,
        PAID,
        REFUSED_BY_CLIENT,
        REFUSED_BY_US,
        CLOSED,
        ON_HOLD,
        CANCELLED
    }

    public enum TechnicianSeniority {
        JUNIOR,
        SENIOR,
        EXPERT,
        PRINCIPAL
    }

    public enum NotificationChannel {
        WHATSAPP
    }

    public enum NotificationEventType {
        SCHEDULED_CONFIRMATION,
        EMERGENCY_RECEIVED,
        JOB_STARTED,
        JOB_COMPLETED,
        MAINTENANCE_REMINDER
    }

    public enum NotificationStatus {
        PENDING,
        SENDING,
        SENT,
        FAILED
    }
}
