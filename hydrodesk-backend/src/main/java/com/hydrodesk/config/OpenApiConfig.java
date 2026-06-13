package com.hydrodesk.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    OpenApiDocumentationProperties openApiDocumentationProperties() {
        return new OpenApiDocumentationProperties(
                "HydroDesk Platform API",
                "1.0.0",
                "/api/v1",
                "specs/001-hydrodesk-platform/contracts/openapi.yaml",
                "bearerAuth"
        );
    }

    public record OpenApiDocumentationProperties(
            String title,
            String version,
            String serverUrl,
            String contractPath,
            String securityScheme
    ) {
    }
}
