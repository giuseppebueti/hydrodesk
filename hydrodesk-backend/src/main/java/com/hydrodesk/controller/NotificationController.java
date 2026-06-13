package com.hydrodesk.controller;

import com.hydrodesk.dto.NotificationDtos.MaintenanceReminderRunResponse;
import com.hydrodesk.dto.NotificationDtos.NotificationLogResponse;
import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.entity.DomainEnums.NotificationStatus;
import com.hydrodesk.notification.NotificationEventPublisher;
import com.hydrodesk.notification.NotificationService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/notifications")
@PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER')")
public class NotificationController {

    private final NotificationService notifications;
    private final NotificationEventPublisher publisher;

    public NotificationController(NotificationService notifications, NotificationEventPublisher publisher) {
        this.notifications = notifications;
        this.publisher = publisher;
    }

    @GetMapping
    PagedResponse<NotificationLogResponse> list(
            @RequestParam(required = false) NotificationStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return notifications.list(status, page, size);
    }

    @PostMapping("/{id}/retry")
    NotificationLogResponse retry(@PathVariable Long id) {
        return notifications.retry(id);
    }

    @PostMapping("/reminders/due")
    MaintenanceReminderRunResponse queueDueReminders(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate through
    ) {
        return new MaintenanceReminderRunResponse(publisher.publishDueMaintenanceReminders(through));
    }
}
