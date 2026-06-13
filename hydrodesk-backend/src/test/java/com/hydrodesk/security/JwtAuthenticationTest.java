package com.hydrodesk.security;

import com.hydrodesk.entity.DomainEnums.Role;
import com.hydrodesk.entity.User;
import com.hydrodesk.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class JwtAuthenticationTest {

    @Test
    void resolvesHydrodeskPrincipalFromKeycloakSubject() {
        UserRepository repository = Mockito.mock(UserRepository.class);
        User user = new User();
        user.setUsername("admin");
        user.setDisplayName("Administrator");
        user.setRoles(Set.of(Role.ADMINISTRATOR));
        user.setActive(true);
        user.setKeycloakUserId("kc-admin");

        Mockito.when(repository.findByKeycloakUserId("kc-admin")).thenReturn(Optional.of(user));

        HydrodeskPrincipalFactory factory = new HydrodeskPrincipalFactory(repository, "preferred_username");
        HydrodeskPrincipal principal = factory.fromJwt(Jwt.withTokenValue("token")
                .header("alg", "none")
                .subject("kc-admin")
                .claim("preferred_username", "admin")
                .build());

        assertThat(principal.username()).isEqualTo("admin");
        assertThat(principal.displayName()).isEqualTo("Administrator");
        assertThat(principal.roles()).contains(Role.ADMINISTRATOR);
    }
}
