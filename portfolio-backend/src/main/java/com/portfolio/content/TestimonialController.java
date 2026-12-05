package com.portfolio.content;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
public class TestimonialController {

    private static final int PUBLIC_MAX_SUBMISSIONS = 4;
    private static final Duration PUBLIC_RATE_WINDOW = Duration.ofMinutes(15);
    private static final int MAX_TRACKED_IPS = 2000;

    private final TestimonialRepository repository;
    private final ContentManagementService contentService;
    private final Map<String, Deque<Instant>> rateLimitBuckets = new LinkedHashMap<>(64, 0.75f, true);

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

    @PostMapping("/api/public/testimonials")
    @ResponseStatus(HttpStatus.CREATED)
    public TestimonialResponse submitPublicReview(
        @Valid @RequestBody PublicTestimonialRequest request,
        HttpServletRequest httpRequest
    ) {
        if (request.hpField() != null && !request.hpField().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid review submission");
        }

        String clientIp = httpRequest != null && httpRequest.getRemoteAddr() != null
            ? httpRequest.getRemoteAddr()
            : "unknown";
        enforcePublicRateLimit(clientIp);

        TestimonialRequest sanitized = new TestimonialRequest(
            request.name().trim(),
            trimToNull(request.role()),
            trimToNull(request.company()),
            request.content().trim(),
            null,
            0,
            true,
            "WRITTEN",
            null,
            null,
            trimToNull(request.projectTitle()),
            null
        );
        return contentService.createTestimonial(sanitized);
    }

    private void enforcePublicRateLimit(String clientIp) {
        Instant now = Instant.now();
        Instant cutoff = now.minus(PUBLIC_RATE_WINDOW);

        synchronized (rateLimitBuckets) {
            Iterator<Map.Entry<String, Deque<Instant>>> it = rateLimitBuckets.entrySet().iterator();
            while (it.hasNext()) {
                Deque<Instant> bucket = it.next().getValue();
                while (!bucket.isEmpty() && bucket.peekFirst().isBefore(cutoff)) {
                    bucket.pollFirst();
                }
                if (bucket.isEmpty()) {
                    it.remove();
                }
            }

            while (rateLimitBuckets.size() >= MAX_TRACKED_IPS && !rateLimitBuckets.containsKey(clientIp)) {
                Iterator<String> oldest = rateLimitBuckets.keySet().iterator();
                if (oldest.hasNext()) {
                    oldest.next();
                    oldest.remove();
                } else {
                    break;
                }
            }

            Deque<Instant> timestamps = rateLimitBuckets.computeIfAbsent(clientIp, k -> new ArrayDeque<>());
            if (timestamps.size() >= PUBLIC_MAX_SUBMISSIONS) {
                throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Too many review submissions. Please try again in a few minutes."
                );
            }
            timestamps.addLast(now);
        }
    }

    private static String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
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