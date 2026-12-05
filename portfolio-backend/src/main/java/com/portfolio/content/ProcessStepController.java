package com.portfolio.content;

import com.portfolio.persistence.OptimisticLockValidator;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
public class ProcessStepController {

    private final ProcessStepRepository repository;
    private final ContentManagementService contentService;

    public ProcessStepController(
        ProcessStepRepository repository,
        ContentManagementService contentService
    ) {
        this.repository = repository;
        this.contentService = contentService;
    }

    @GetMapping("/api/public/process-steps")
    public List<ProcessStepResponse> getPublicSteps(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findByPublishedTrueOrderByStepNumberAsc()
                .stream()
                .limit(boundedLimit)
                .map(ProcessStepResponse::from)
                .toList()
        );
    }

    @GetMapping("/api/admin/process-steps")
    public List<ProcessStepResponse> getAdminSteps(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findAllByOrderByStepNumberAsc()
                .stream()
                .limit(boundedLimit)
                .map(ProcessStepResponse::from)
                .toList()
        );
    }

    @PostMapping("/api/admin/process-steps")
    @ResponseStatus(HttpStatus.CREATED)
    public ProcessStepResponse createStep(@Valid @RequestBody ProcessStepRequest request) {
        return contentService.executeWrite(() -> {
            ProcessStep step = ProcessStep.create(UUID.randomUUID(), request);
            return ProcessStepResponse.from(repository.save(step));
        });
    }

    @PutMapping("/api/admin/process-steps/{id}")
    public ProcessStepResponse updateStep(
        @PathVariable UUID id,
        @Valid @RequestBody ProcessStepRequest request
    ) {
        return contentService.executeWrite(() -> {
            ProcessStep step = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Process step not found"
                ));
            OptimisticLockValidator.assertMatchesIfProvided(
                ProcessStep.class,
                id,
                request.version(),
                step.getVersion()
            );
            step.update(request);
            return ProcessStepResponse.from(repository.saveAndFlush(step));
        });
    }

    @DeleteMapping("/api/admin/process-steps/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteStep(@PathVariable UUID id) {
        contentService.executeWriteVoid(() -> {
            ProcessStep step = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Process step not found"
                ));
            repository.delete(step);
        });
    }
}
