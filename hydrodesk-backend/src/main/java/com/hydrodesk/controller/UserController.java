package com.hydrodesk.controller;

import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.dto.UserDtos.UserCreateRequest;
import com.hydrodesk.dto.UserDtos.UserProfileUpdate;
import com.hydrodesk.dto.UserDtos.UserSummary;
import com.hydrodesk.dto.UserDtos.UserUpdateRequest;
import com.hydrodesk.security.HydrodeskPrincipal;
import com.hydrodesk.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserService users;

    public UserController(UserService users) {
        this.users = users;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'ACCOUNTANT')")
    PagedResponse<UserSummary> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return users.list(page, size);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    @ResponseStatus(HttpStatus.CREATED)
    UserSummary create(@Valid @RequestBody UserCreateRequest request) {
        return users.create(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    UserSummary update(@PathVariable Long id, @Valid @RequestBody UserUpdateRequest request) {
        return users.update(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable Long id) {
        users.delete(id);
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    UserSummary me(@AuthenticationPrincipal HydrodeskPrincipal principal) {
        return users.profile(principal.userId());
    }

    @PutMapping("/me")
    @PreAuthorize("isAuthenticated()")
    UserSummary updateMe(
            @AuthenticationPrincipal HydrodeskPrincipal principal,
            @Valid @RequestBody UserProfileUpdate request
    ) {
        return users.updateProfile(principal.userId(), request);
    }
}
