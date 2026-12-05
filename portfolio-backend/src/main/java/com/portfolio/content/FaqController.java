package com.portfolio.content;

import com.portfolio.persistence.OptimisticLockValidator;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
public class FaqController {

    private final FaqRepository repository;
    private final ContentManagementService contentService;

    public FaqController(
        FaqRepository repository,
        ContentManagementService contentService
    ) {
        this.repository = repository;
        this.contentService = contentService;
    }

    @GetMapping("/api/public/faqs")
    public List<FaqResponse> getPublicFaqs(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findByPublishedTrueOrderByDisplayOrderAscQuestionAsc()
                .stream()
                .limit(boundedLimit)
                .map(FaqResponse::from)
                .toList()
        );
    }

    @GetMapping("/api/admin/faqs")
    public List<FaqResponse> getAdminFaqs(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findAllByOrderByDisplayOrderAscQuestionAsc()
                .stream()
                .limit(boundedLimit)
                .map(FaqResponse::from)
                .toList()
        );
    }

    @PostMapping("/api/admin/faqs")
    @ResponseStatus(HttpStatus.CREATED)
    public FaqResponse create(@Valid @RequestBody FaqRequest request) {
        return contentService.executeWrite(() -> {
            Faq faq = Faq.create(UUID.randomUUID(), request);
            return FaqResponse.from(repository.save(faq));
        });
    }

    @PutMapping("/api/admin/faqs/{id}")
    public FaqResponse update(
        @PathVariable UUID id,
        @Valid @RequestBody FaqRequest request
    ) {
        return contentService.executeWrite(() -> {
            Faq faq = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "FAQ not found"
                ));
            OptimisticLockValidator.assertMatchesIfProvided(
                Faq.class,
                id,
                request.version(),
                faq.getVersion()
            );
            faq.update(request);
            return FaqResponse.from(repository.saveAndFlush(faq));
        });
    }

    @DeleteMapping("/api/admin/faqs/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        contentService.executeWriteVoid(() -> {
            Faq faq = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "FAQ not found"
                ));
            repository.delete(faq);
        });
    }
}
