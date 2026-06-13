package com.hydrodesk.security;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

@Component
public class HydrodeskJwtAuthenticationConverter implements Converter<Jwt, UsernamePasswordAuthenticationToken> {

    private final HydrodeskPrincipalFactory principals;

    public HydrodeskJwtAuthenticationConverter(HydrodeskPrincipalFactory principals) {
        this.principals = principals;
    }

    @Override
    public UsernamePasswordAuthenticationToken convert(Jwt jwt) {
        HydrodeskPrincipal principal = principals.fromJwt(jwt);
        return new UsernamePasswordAuthenticationToken(
                principal,
                jwt,
                principal.roles().stream()
                        .map(role -> new SimpleGrantedAuthority("ROLE_" + role.name()))
                        .toList()
        );
    }
}
