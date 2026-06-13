package com.hydrodesk.controller;

import com.hydrodesk.dto.InventoryDtos.JobMaterialResponse;
import com.hydrodesk.dto.InventoryDtos.MaterialUsageRequest;
import com.hydrodesk.dto.InventoryDtos.PartCreateRequest;
import com.hydrodesk.dto.InventoryDtos.PartResponse;
import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.security.HydrodeskPrincipal;
import com.hydrodesk.service.InventoryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
public class InventoryController {

    private final InventoryService inventory;

    public InventoryController(InventoryService inventory) {
        this.inventory = inventory;
    }

    @GetMapping("/inventory/parts")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER', 'TECHNICIAN')")
    PagedResponse<PartResponse> parts(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return inventory.listParts(q, page, size);
    }

    @PostMapping("/inventory/parts")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER')")
    @ResponseStatus(HttpStatus.CREATED)
    PartResponse createPart(
            @AuthenticationPrincipal HydrodeskPrincipal principal,
            @Valid @RequestBody PartCreateRequest request
    ) {
        return inventory.createPart(request, principal.userId());
    }

    @GetMapping("/inventory/parts/low-stock")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER')")
    List<PartResponse> lowStock() {
        return inventory.lowStock();
    }

    @GetMapping("/jobs/{id}/materials")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER', 'TECHNICIAN')")
    List<JobMaterialResponse> jobMaterials(@PathVariable Long id) {
        return inventory.jobMaterials(id);
    }

    @PostMapping("/jobs/{id}/materials")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER', 'TECHNICIAN')")
    @ResponseStatus(HttpStatus.CREATED)
    JobMaterialResponse addMaterial(
            @AuthenticationPrincipal HydrodeskPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody MaterialUsageRequest request
    ) {
        return inventory.addMaterialUsage(principal.userId(), principal.roles(), id, request);
    }
}
