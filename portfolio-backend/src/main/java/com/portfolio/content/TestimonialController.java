package com.portfolio.content;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
public class TestimonialController {

    private final TestimonialRepository repository;
    private final ContentManagementService contentService;

    public TestimonialController(
        TestimonialRepository repository,
        ContentManagementService contentService
    ) {
        this.repository = repository;
        this.contentService = contentService;
    }

    @GetMapping("/api/public/testimonials")
    public List<TestimonialResponse> getPublicTestimonials(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findByPublishedTrueOrderByDisplayOrderAscCreatedAtDesc()
                .stream()
                .limit(boundedLimit)
                .map(TestimonialResponse::from)
                .toList()
        );
    }

    @GetMapping("/api/admin/testimonials")
    public List<TestimonialResponse> getAdminTestimonials(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findAllByOrderByDisplayOrderAscCreatedAtDesc()
                .stream()
                .limit(boundedLimit)
                .map(TestimonialResponse::from)
                .toList()
        );
    }

    @PostMapping("/api/admin/testimonials")
    @ResponseStatus(HttpStatus.CREATED)
    public TestimonialResponse create(
        @Valid @RequestBody TestimonialRequest request
    ) {
        return contentService.createTestimonial(request);
    }

    @PutMapping("/api/admin/testimonials/{id}")
    public TestimonialResponse update(
        @PathVariable UUID id,
        @Valid @RequestBody TestimonialRequest request
    ) {
        return contentService.updateTestimonial(id, request);
    }

    @DeleteMapping("/api/admin/testimonials/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        contentService.deleteTestimonial(id);
    }
}