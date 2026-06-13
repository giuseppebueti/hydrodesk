package com.hydrodesk.security;

import com.hydrodesk.entity.User;
import com.hydrodesk.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

@Component
public class HydrodeskPrincipalFactory {

    private final UserRepository users;
    private final String principalClaim;

    public HydrodeskPrincipalFactory(
            UserRepository users,
            @Value("${hydrodesk.security.principal-claim}") String principalClaim
    ) {
        this.users = users;
        this.principalClaim = principalClaim;
    }

    public HydrodeskPrincipal fromJwt(Jwt jwt) {
        User user = users.findByKeycloakUserId(jwt.getSubject())
                .or(() -> findByConfiguredPrincipal(jwt))
                .or(() -> findByEmail(jwt))
                .filter(User::isActive)
                .orElseThrow(() -> new BadCredentialsException("Authenticated user is not provisioned in HydroDesk"));

        return new HydrodeskPrincipal(
                user.getId(),
                user.getUsername(),
                user.getDisplayName(),
                user.getRoles()
        );
    }

    private java.util.Optional<User> findByConfiguredPrincipal(Jwt jwt) {
        String username = jwt.getClaimAsString(principalClaim);
        if (username == null || username.isBlank()) {
            return java.util.Optional.empty();
        }
        return users.findByUsernameIgnoreCase(username);
    }

    private java.util.Optional<User> findByEmail(Jwt jwt) {
        String email = jwt.getClaimAsString("email");
        if (email == null || email.isBlank()) {
            return java.util.Optional.empty();
        }
        return users.findByEmailIgnoreCase(email);
    }
}
