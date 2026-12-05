package com.portfolio.content;

import com.portfolio.persistence.OptimisticLockValidator;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
public class ExperienceController {

    private final ExperienceRepository repository;
    private final ContentManagementService contentService;

    public ExperienceController(
        ExperienceRepository repository,
        ContentManagementService contentService
    ) {
        this.repository = repository;
        this.contentService = contentService;
    }

    @GetMapping("/api/public/experiences")
    public List<ExperienceResponse> getPublicExperiences(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findByPublishedTrueOrderByDisplayOrderAscStartDateDesc()
                .stream()
                .limit(boundedLimit)
                .map(ExperienceResponse::from)
                .toList()
        );
    }

    @GetMapping("/api/admin/experiences")
    public List<ExperienceResponse> getAdminExperiences(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findAllByOrderByDisplayOrderAscStartDateDesc()
                .stream()
                .limit(boundedLimit)
                .map(ExperienceResponse::from)
                .toList()
        );
    }

    @PostMapping("/api/admin/experiences")
    @ResponseStatus(HttpStatus.CREATED)
    public ExperienceResponse createExperience(
        @Valid @RequestBody ExperienceRequest request
    ) {
        return contentService.executeWrite(() -> {
            Experience item = Experience.create(UUID.randomUUID(), request);
            return ExperienceResponse.from(repository.save(item));
        });
    }

    @PutMapping("/api/admin/experiences/{id}")
    public ExperienceResponse updateExperience(
        @PathVariable UUID id,
        @Valid @RequestBody ExperienceRequest request
    ) {
        return contentService.executeWrite(() -> {
            Experience item = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Experience entry not found"
                ));
            OptimisticLockValidator.assertMatchesIfProvided(
                Experience.class,
                id,
                request.version(),
                item.getVersion()
            );

            item.update(request);
            return ExperienceResponse.from(repository.saveAndFlush(item));
        });
    }

    @DeleteMapping("/api/admin/experiences/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteExperience(@PathVariable UUID id) {
        contentService.executeWriteVoid(() -> {
            Experience item = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Experience entry not found"
                ));
            repository.delete(item);
        });
    }
}
