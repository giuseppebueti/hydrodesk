package com.hydrodesk.notification;

import com.hydrodesk.entity.Customer;
import com.hydrodesk.entity.DomainEnums.InstallationStatus;
import com.hydrodesk.entity.DomainEnums.NotificationEventType;
import com.hydrodesk.entity.DomainEnums.ServiceRequestType;
import com.hydrodesk.entity.Installation;
import com.hydrodesk.entity.Job;
import com.hydrodesk.entity.ServiceRequest;
import com.hydrodesk.repository.InstallationRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Component
public class NotificationEventPublisher {

    private final ApplicationEventPublisher events;
    private final InstallationRepository installations;

    public NotificationEventPublisher(ApplicationEventPublisher events, InstallationRepository installations) {
        this.events = events;
        this.installations = installations;
    }

    public void publishScheduled(Job job) {
        Customer customer = job.getServiceRequest().getCustomer();
        publish(customer, job.getId(), NotificationEventType.SCHEDULED_CONFIRMATION,
                "Job " + job.getId() + " scheduled from " + job.getScheduledStart() + " to " + job.getScheduledEnd(),
                "HydroDesk: your appointment is scheduled for " + job.getScheduledStart() + ".");
    }

    public void publishEmergency(ServiceRequest request) {
        if (request.getType() != ServiceRequestType.EMERGENCY) {
            return;
        }
        publish(request.getCustomer(), null, NotificationEventType.EMERGENCY_RECEIVED,
                "Emergency request " + request.getId() + " received",
                "HydroDesk: your emergency request has been received. Our team will contact you shortly.");
    }

    public void publishJobStarted(Job job) {
        Customer customer = job.getServiceRequest().getCustomer();
        publish(customer, job.getId(), NotificationEventType.JOB_STARTED,
                "Job " + job.getId() + " started",
                "HydroDesk: your technician has started the scheduled job.");
    }

    public void publishJobCompleted(Job job) {
        Customer customer = job.getServiceRequest().getCustomer();
        publish(customer, job.getId(), NotificationEventType.JOB_COMPLETED,
                "Job " + job.getId() + " completed",
                "HydroDesk: your job is complete. Thank you.");
    }

    @Transactional(readOnly = true)
    public int publishDueMaintenanceReminders(LocalDate through) {
        LocalDate boundary = through == null ? LocalDate.now().plusDays(14) : through;
        var due = installations.findByNextServiceDateLessThanEqualAndStatusOrderByNextServiceDateAscIdAsc(
                boundary,
                InstallationStatus.ACTIVE
        );
        due.forEach(this::publishMaintenanceReminder);
        return due.size();
    }

    public void publishMaintenanceReminder(Installation installation) {
        Customer customer = installation.getCustomer();
        publish(customer, null, NotificationEventType.MAINTENANCE_REMINDER,
                "Maintenance reminder for installation " + installation.getId() + " due " + installation.getNextServiceDate(),
                "HydroDesk: maintenance is due on " + installation.getNextServiceDate() + ". Contact us to schedule service.");
    }

    private void publish(Customer customer, Long jobId, NotificationEventType eventType, String summary, String body) {
        String recipient = recipient(customer);
        if (recipient == null) {
            return;
        }
        events.publishEvent(new CustomerNotificationEvent(
                jobId,
                customer.getId(),
                eventType,
                recipient,
                summary,
                body
        ));
    }

    private String recipient(Customer customer) {
        if (customer == null) {
            return null;
        }
        String whatsapp = trimToNull(customer.getWhatsappPhone());
        return whatsapp == null ? trimToNull(customer.getPhone()) : whatsapp;
    }

    private String trimToNull(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        return value.trim();
    }

    public record CustomerNotificationEvent(
            Long jobId,
            Long customerId,
            NotificationEventType eventType,
            String recipientPhone,
            String payloadSummary,
            String messageBody
    ) {
    }
}
