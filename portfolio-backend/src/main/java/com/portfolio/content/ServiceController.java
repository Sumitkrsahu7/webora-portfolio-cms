package com.portfolio.content;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
public class ServiceController {

    private final ServiceRepository repository;
    private final ContentManagementService contentService;

    public ServiceController(
        ServiceRepository repository,
        ContentManagementService contentService
    ) {
        this.repository = repository;
        this.contentService = contentService;
    }

    @GetMapping("/api/public/services")
    public List<ServiceResponse> getPublicServices(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findByPublishedTrueOrderByDisplayOrderAscTitleAsc()
                .stream()
                .limit(boundedLimit)
                .map(ServiceResponse::from)
                .toList()
        );
    }

    @GetMapping("/api/public/services/{slug}")
    public ServiceResponse getPublicServiceBySlug(@PathVariable String slug) {
        return contentService.executeReadOnly(() ->
            repository.findBySlugIgnoreCaseAndPublishedTrue(slug)
                .map(ServiceResponse::from)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Service not found"
                ))
        );
    }

    @GetMapping("/api/admin/services")
    public List<ServiceResponse> getAdminServices(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findAllByOrderByDisplayOrderAscTitleAsc()
                .stream()
                .limit(boundedLimit)
                .map(ServiceResponse::from)
                .toList()
        );
    }

    @PostMapping("/api/admin/services")
    @ResponseStatus(HttpStatus.CREATED)
    public ServiceResponse createService(
        @Valid @RequestBody ServiceRequest request
    ) {
        return contentService.createService(request);
    }

    @PutMapping("/api/admin/services/{id}")
    public ServiceResponse updateService(
        @PathVariable UUID id,
        @Valid @RequestBody ServiceRequest request
    ) {
        return contentService.updateService(id, request);
    }

    @DeleteMapping("/api/admin/services/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteService(@PathVariable UUID id) {
        contentService.deleteService(id);
    }
}
