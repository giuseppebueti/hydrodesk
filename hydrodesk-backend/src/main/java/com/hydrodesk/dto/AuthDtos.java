package com.hydrodesk.dto;

import java.util.Set;

public final class AuthDtos {
    private AuthDtos() {
    }

    public record SessionResponse(
            String username,
            Set<String> roles,
            String displayName
    ) {
    }
}
