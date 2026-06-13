package com.hydrodesk.notification;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(prefix = "hydrodesk.notifications", name = "provider", havingValue = "dev", matchIfMissing = true)
public class DevWhatsAppProvider implements WhatsAppNotificationProvider {

    @Override
    public String providerName() {
        return "dev-stub";
    }

    @Override
    public WhatsAppSendResult send(WhatsAppMessage message) {
        return new WhatsAppSendResult("dev-" + Math.abs((message.recipientPhone() + message.body()).hashCode()), "stubbed");
    }
}
