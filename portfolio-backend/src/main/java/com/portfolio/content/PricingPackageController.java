package com.portfolio.content;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
public class PricingPackageController {

    private final PricingPackageRepository repository;
    private final ContentManagementService contentService;

    public PricingPackageController(
        PricingPackageRepository repository,
        ContentManagementService contentService
    ) {
        this.repository = repository;
        this.contentService = contentService;
    }

    @GetMapping("/api/public/pricing")
    public List<PricingPackageResponse> getPublicPricing(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findByPublishedTrueOrderByDisplayOrderAscNameAsc()
                .stream()
                .limit(boundedLimit)
                .map(PricingPackageResponse::from)
                .toList()
        );
    }

    @GetMapping("/api/admin/pricing")
    public List<PricingPackageResponse> getAdminPricing(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findAllByOrderByDisplayOrderAscNameAsc()
                .stream()
                .limit(boundedLimit)
                .map(PricingPackageResponse::from)
                .toList()
        );
    }

    @PostMapping("/api/admin/pricing")
    @ResponseStatus(HttpStatus.CREATED)
    public PricingPackageResponse createPackage(@Valid @RequestBody PricingPackageRequest request) {
        return contentService.createPricingPackage(request);
    }

    @PutMapping("/api/admin/pricing/{id}")
    public PricingPackageResponse updatePackage(
        @PathVariable UUID id,
        @Valid @RequestBody PricingPackageRequest request
    ) {
        return contentService.updatePricingPackage(id, request);
    }

    @DeleteMapping("/api/admin/pricing/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePackage(@PathVariable UUID id) {
        contentService.deletePricingPackage(id);
    }
}
