package com.portfolio.content;

import com.portfolio.persistence.OptimisticLockValidator;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
public class ServicePolicyController {

    private final ServicePolicyRepository repository;
    private final ContentManagementService contentService;

    public ServicePolicyController(
        ServicePolicyRepository repository,
        ContentManagementService contentService
    ) {
        this.repository = repository;
        this.contentService = contentService;
    }

    @GetMapping("/api/public/policies")
    public List<ServicePolicyResponse> getPublicPolicies(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findByPublishedTrueOrderByDisplayOrderAscTitleAsc()
                .stream()
                .limit(boundedLimit)
                .map(ServicePolicyResponse::from)
                .toList()
        );
    }

    @GetMapping("/api/admin/policies")
    public List<ServicePolicyResponse> getAdminPolicies(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findAllByOrderByDisplayOrderAscTitleAsc()
                .stream()
                .limit(boundedLimit)
                .map(ServicePolicyResponse::from)
                .toList()
        );
    }

    @PostMapping("/api/admin/policies")
    @ResponseStatus(HttpStatus.CREATED)
    public ServicePolicyResponse createPolicy(@Valid @RequestBody ServicePolicyRequest request) {
        return contentService.executeWrite(() -> {
            ServicePolicy policy = ServicePolicy.create(UUID.randomUUID(), request);
            return ServicePolicyResponse.from(repository.save(policy));
        });
    }

    @PutMapping("/api/admin/policies/{id}")
    public ServicePolicyResponse updatePolicy(
        @PathVariable UUID id,
        @Valid @RequestBody ServicePolicyRequest request
    ) {
        return contentService.executeWrite(() -> {
            ServicePolicy policy = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Service policy not found"
                ));
            OptimisticLockValidator.assertMatchesIfProvided(
                ServicePolicy.class,
                id,
                request.version(),
                policy.getVersion()
            );
            policy.update(request);
            return ServicePolicyResponse.from(repository.saveAndFlush(policy));
        });
    }

    @DeleteMapping("/api/admin/policies/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePolicy(@PathVariable UUID id) {
        contentService.executeWriteVoid(() -> {
            ServicePolicy policy = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Service policy not found"
                ));
            repository.delete(policy);
        });
    }
}
