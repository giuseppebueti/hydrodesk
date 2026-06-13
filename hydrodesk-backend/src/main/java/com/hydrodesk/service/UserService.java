package com.hydrodesk.service;

import com.hydrodesk.audit.AuditService;
import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.dto.UserDtos.UserCreateRequest;
import com.hydrodesk.dto.UserDtos.UserProfileUpdate;
import com.hydrodesk.dto.UserDtos.UserSummary;
import com.hydrodesk.dto.UserDtos.UserUpdateRequest;
import com.hydrodesk.entity.DomainEnums.Role;
import com.hydrodesk.entity.TechnicianProfile;
import com.hydrodesk.entity.User;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.repository.TechnicianProfileRepository;
import com.hydrodesk.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashSet;
import java.util.Optional;

@Service
public class UserService {
    private static final String KEYCLOAK_MANAGED_PASSWORD = "KEYCLOAK_MANAGED";

    private final UserRepository users;
    private final TechnicianProfileRepository technicians;
    private final AuditService audit;

    public UserService(
            UserRepository users,
            TechnicianProfileRepository technicians,
            AuditService audit
    ) {
        this.users = users;
        this.technicians = technicians;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PagedResponse<UserSummary> list(int page, int size) {
        PageRequest pageable = PageRequest.of(normalizePage(page), normalizeSize(size));
        return PagedResponse.from(users.findAllByOrderByDisplayNameAscIdAsc(pageable).map(this::toSummary));
    }

    @Transactional
    public UserSummary create(UserCreateRequest request) {
        String username = request.username().trim();
        String email = request.email().trim();
        if (users.findByUsernameIgnoreCase(username).isPresent()) {
            throw new BusinessRuleException("Username already exists");
        }
        if (users.findByEmailIgnoreCase(email).isPresent()) {
            throw new BusinessRuleException("Email already exists");
        }

        User user = new User();
        user.setUsername(username);
        user.setPasswordHash(KEYCLOAK_MANAGED_PASSWORD);
        user.setDisplayName(request.displayName().trim());
        user.setEmail(email);
        user.setPhone(trimToNull(request.phone()));
        user.setRoles(new LinkedHashSet<>(request.roles()));
        user.setActive(request.active() == null || request.active());

        User saved = users.save(user);
        syncTechnicianProfile(saved, request.technicianDailyCost());
        audit.record("USER_CREATED", "User", saved.getId());
        return toSummary(saved);
    }

    @Transactional
    public UserSummary update(Long id, UserUpdateRequest request) {
        User user = users.findById(id)
                .orElseThrow(() -> new BusinessRuleException("User not found"));
        String username = request.username().trim();
        String email = request.email().trim();
        users.findByUsernameIgnoreCase(username)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new BusinessRuleException("Username already exists");
                });
        users.findByEmailIgnoreCase(email)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new BusinessRuleException("Email already exists");
                });
        if (!user.getUsername().equalsIgnoreCase(username)) {
            throw new BusinessRuleException("Username must stay aligned with Keycloak and cannot be changed here");
        }
        user.setUsername(username);
        user.setDisplayName(request.displayName().trim());
        user.setEmail(email);
        user.setPhone(trimToNull(request.phone()));
        user.setRoles(new LinkedHashSet<>(request.roles()));
        user.setActive(request.active() == null || request.active());
        User saved = users.save(user);
        syncTechnicianProfile(saved, request.technicianDailyCost());
        audit.record("USER_UPDATED", "User", saved.getId());
        return toSummary(saved);
    }

    @Transactional
    public void delete(Long id) {
        User user = users.findById(id)
                .orElseThrow(() -> new BusinessRuleException("User not found"));
        user.setActive(false);
        User saved = users.save(user);
        audit.record("USER_DEACTIVATED", "User", saved.getId());
    }

    @Transactional(readOnly = true)
    public UserSummary profile(Long userId) {
        User user = users.findById(userId)
                .orElseThrow(() -> new BusinessRuleException("User not found"));
        return toSummary(user);
    }

    @Transactional
    public UserSummary updateProfile(Long userId, UserProfileUpdate request) {
        User user = users.findById(userId)
                .orElseThrow(() -> new BusinessRuleException("User not found"));
        String email = request.email().trim();
        users.findByEmailIgnoreCase(email)
                .filter(existing -> !existing.getId().equals(userId))
                .ifPresent(existing -> {
                    throw new BusinessRuleException("Email already exists");
                });
        user.setDisplayName(request.displayName().trim());
        user.setEmail(email);
        user.setPhone(trimToNull(request.phone()));
        User saved = users.save(user);
        audit.record("USER_PROFILE_UPDATED", "User", saved.getId());
        return toSummary(saved);
    }

    private int normalizePage(int page) {
        return Math.max(page, 0);
    }

    private int normalizeSize(int size) {
        if (size <= 0) {
            return 20;
        }
        return Math.min(size, 100);
    }

    private UserSummary toSummary(User user) {
        BigDecimal technicianDailyCost = technicians.findByUserId(user.getId())
                .map(TechnicianProfile::getDailyCost)
                .orElse(null);
        return new UserSummary(
                user.getId(),
                user.getUsername(),
                user.getDisplayName(),
                user.getEmail(),
                user.getPhone(),
                user.isActive(),
                user.getRoles(),
                technicianDailyCost
        );
    }

    private void syncTechnicianProfile(User user, BigDecimal dailyCost) {
        Optional<TechnicianProfile> existing = technicians.findByUserId(user.getId());
        if (!user.getRoles().contains(Role.TECHNICIAN)) {
            existing.ifPresent(profile -> {
                profile.setActive(false);
                technicians.save(profile);
            });
            return;
        }
        TechnicianProfile profile = existing.orElseGet(() -> {
            TechnicianProfile created = new TechnicianProfile();
            created.setUser(user);
            created.setSkills("General plumbing and HVAC");
            created.setServiceAreas("Padova");
            created.setDailyCapacity(8);
            return created;
        });
        profile.setActive(user.isActive());
        profile.setDailyCost(dailyCost == null ? BigDecimal.ZERO : dailyCost);
        technicians.save(profile);
    }

    private String trimToNull(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        return value.trim();
    }
}
