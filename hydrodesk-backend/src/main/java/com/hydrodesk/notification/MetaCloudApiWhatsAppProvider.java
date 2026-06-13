package com.hydrodesk.notification;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Component
@ConditionalOnProperty(prefix = "hydrodesk.notifications", name = "provider", havingValue = "meta")
public class MetaCloudApiWhatsAppProvider implements WhatsAppNotificationProvider {

    private final RestClient restClient;
    private final String baseUrl;
    private final String phoneNumberId;
    private final String token;

    public MetaCloudApiWhatsAppProvider(
            @Value("${hydrodesk.notifications.meta.base-url:https://graph.facebook.com/v19.0}") String baseUrl,
            @Value("${hydrodesk.notifications.meta.phone-number-id:}") String phoneNumberId,
            @Value("${hydrodesk.notifications.meta.token:}") String token
    ) {
        this.restClient = RestClient.create();
        this.baseUrl = baseUrl;
        this.phoneNumberId = phoneNumberId;
        this.token = token;
    }

    @Override
    public String providerName() {
        return "meta-cloud-api";
    }

    @Override
    public WhatsAppSendResult send(WhatsAppMessage message) {
        if (isBlank(phoneNumberId) || isBlank(token)) {
            throw new IllegalStateException("Meta WhatsApp provider is not configured");
        }
        @SuppressWarnings("unchecked")
        Map<String, Object> response = restClient.post()
                .uri(baseUrl + "/" + phoneNumberId + "/messages")
                .headers(headers -> headers.setBearerAuth(token))
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                        "messaging_product", "whatsapp",
                        "to", message.recipientPhone(),
                        "type", "text",
                        "text", Map.of("preview_url", false, "body", message.body())
                ))
                .retrieve()
                .body(Map.class);
        String providerMessageId = extractMessageId(response);
        return new WhatsAppSendResult(providerMessageId, "accepted");
    }

    private String extractMessageId(Map<String, Object> response) {
        if (response == null) {
            return null;
        }
        Object messages = response.get("messages");
        if (messages instanceof List<?> values && !values.isEmpty() && values.get(0) instanceof Map<?, ?> first) {
            Object id = first.get("id");
            return id == null ? null : String.valueOf(id);
        }
        return null;
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}
