package com.hydrodesk.dto;

import com.hydrodesk.entity.DomainEnums.Role;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.Set;

public final class UserDtos {
    private UserDtos() {
    }

    public record UserSummary(
            Long id,
            String username,
            String displayName,
            String email,
            String phone,
            boolean active,
            Set<Role> roles,
            BigDecimal technicianDailyCost
    ) {
    }

    public record UserCreateRequest(
            @NotBlank String username,
            @NotBlank String displayName,
            @NotBlank @Email String email,
            String phone,
            @NotEmpty Set<Role> roles,
            @DecimalMin("0.00") BigDecimal technicianDailyCost,
            Boolean active
    ) {
    }

    public record UserUpdateRequest(
            @NotBlank String username,
            @NotBlank String displayName,
            @NotBlank @Email String email,
            String phone,
            @NotEmpty Set<Role> roles,
            @DecimalMin("0.00") BigDecimal technicianDailyCost,
            Boolean active
    ) {
    }

    public record UserProfileUpdate(
            @NotBlank String displayName,
            @NotBlank @Email String email,
            String phone
    ) {
    }
}
