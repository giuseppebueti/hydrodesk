package com.hydrodesk.notification;

public interface WhatsAppNotificationProvider {

    String providerName();

    WhatsAppSendResult send(WhatsAppMessage message);

    record WhatsAppMessage(
            String recipientPhone,
            String body,
            String eventType
    ) {
    }

    record WhatsAppSendResult(
            String providerMessageId,
            String providerStatus
    ) {
    }
}
