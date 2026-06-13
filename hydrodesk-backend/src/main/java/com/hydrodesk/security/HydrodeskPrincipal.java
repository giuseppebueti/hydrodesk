package com.hydrodesk.security;

import com.hydrodesk.entity.DomainEnums.Role;

import java.util.Set;

public record HydrodeskPrincipal(
        Long userId,
        String username,
        String displayName,
        Set<Role> roles
) {
}
