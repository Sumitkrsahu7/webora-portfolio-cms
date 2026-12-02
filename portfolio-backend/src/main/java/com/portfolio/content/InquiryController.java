package com.portfolio.content;

import com.portfolio.persistence.OptimisticLockValidator;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.lang.Nullable;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Public and admin endpoints for client inquiries and quote requests.
 *
 * Note: Per-IP rate-limiting buckets are stored in JVM memory for a single backend instance
 * and are not shared across multiple horizontal replicas.
 */
@RestController
public class InquiryController {

    private static final int DEFAULT_MAX_SUBMISSIONS = 6;
    private static final Duration DEFAULT_WINDOW = Duration.ofMinutes(10);
    private static final int DEFAULT_MAX_TRACKED_IPS = 5000;

    private final InquiryRepository repository;
    private final InquiryNotificationService notificationService;
    private final ContentManagementService contentService;
    private final int maxSubmissionsPerWindow;
    private final Duration rateLimitWindow;
    private final int maxTrackedIps;
    private final Clock clock;

    // Access-ordered map protected by intrinsic lock for deterministic concurrency safety and hard memory cap.
    private final Map<String, Deque<Instant>> rateLimitBuckets = new LinkedHashMap<>(64, 0.75f, true);

    public InquiryController(InquiryRepository repository) {
        this(repository, null);
    }

    public InquiryController(
        InquiryRepository repository,
        @Nullable InquiryNotificationService notificationService
    ) {
        this(
            repository,
            notificationService,
            null,
            DEFAULT_MAX_SUBMISSIONS,
            DEFAULT_WINDOW.toMinutes(),
            DEFAULT_MAX_TRACKED_IPS
        );
    }

    @Autowired
    public InquiryController(
        InquiryRepository repository,
        @Nullable InquiryNotificationService notificationService,
        @Nullable ContentManagementService contentService,
        @Value("${app.security.inquiry-rate-limit.max-submissions:6}") int maxSubmissionsPerWindow,
        @Value("${app.security.inquiry-rate-limit.window-minutes:10}") long windowMinutes,
        @Value("${app.security.inquiry-rate-limit.max-tracked-ips:5000}") int maxTrackedIps
    ) {
        this(
            repository,
            notificationService,
            contentService,
            maxSubmissionsPerWindow,
            Duration.ofMinutes(Math.max(1, windowMinutes)),
            maxTrackedIps,
            Clock.systemUTC()
        );
    }

    InquiryController(
        InquiryRepository repository,
        @Nullable InquiryNotificationService notificationService,
        @Nullable ContentManagementService contentService,
        int maxSubmissionsPerWindow,
        Duration rateLimitWindow,
        int maxTrackedIps,
        Clock clock
    ) {
        this.repository = repository;
        this.notificationService = notificationService;
        this.contentService = contentService;
        this.maxSubmissionsPerWindow = Math.max(1, maxSubmissionsPerWindow);
        this.rateLimitWindow = rateLimitWindow != null ? rateLimitWindow : DEFAULT_WINDOW;
        this.maxTrackedIps = Math.max(10, maxTrackedIps);
        this.clock = clock != null ? clock : Clock.systemUTC();
    }

    // Public contact and quote form submission
    @PostMapping("/api/public/inquiries")
    @ResponseStatus(HttpStatus.CREATED)
    public PublicInquiryAckResponse create(
        @Valid @RequestBody InquiryRequest request,
        HttpServletRequest httpRequest
    ) {
        // Silent honeypot drop to avoid tipping off automated form bots
        if (request.hpField() != null && !request.hpField().isBlank()) {
            return PublicInquiryAckResponse.ignoredHoneypot(request.inquiryType());
        }

        enforceRateLimit(resolveClientKey(httpRequest));

        Inquiry inquiry = Inquiry.create(UUID.randomUUID(), request);
        Inquiry saved = contentService != null
            ? contentService.saveInquiry(inquiry)
            : repository.save(inquiry);

        if (notificationService != null) {
            notificationService.notifyNewInquiry(saved);
        }
        return PublicInquiryAckResponse.from(saved);
    }

    // Admin inquiry and quote lead management
    @GetMapping("/api/admin/inquiries")
    public Page<InquiryResponse> getAll(
        @RequestParam(required = false) String status,
        @RequestParam(required = false) String inquiryType,
        @RequestParam(required = false) String search,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid pagination parameters"
            );
        }
        Pageable pageable = PageRequest.of(page, size);
        if (contentService != null) {
            return contentService.getInquiriesPage(status, inquiryType, search, pageable);
        }
        String normalizedStatus = ContentManagementService.normalizeInquiryStatusFilter(status);
        String normalizedType = ContentManagementService.normalizeInquiryTypeFilter(inquiryType);
        String searchPattern = ContentManagementService.buildLikePattern(search);
        return repository
            .searchAdminInquiries(normalizedStatus, normalizedType, searchPattern, pageable)
            .map(InquiryResponse::from);
    }

    @GetMapping("/api/admin/inquiries/summary")
    public InquirySummaryResponse getSummary() {
        if (contentService != null) {
            return contentService.getInquirySummary();
        }
        List<Object[]> rows = repository.summarizeCounts();
        if (rows == null || rows.isEmpty() || rows.get(0) == null || rows.get(0).length < 5) {
            return InquirySummaryResponse.empty();
        }
        Object[] row = rows.get(0);
        return new InquirySummaryResponse(
            ((Number) row[0]).longValue(),
            ((Number) row[1]).longValue(),
            ((Number) row[2]).longValue(),
            ((Number) row[3]).longValue(),
            ((Number) row[4]).longValue()
        );
    }

    @PatchMapping("/api/admin/inquiries/{id}/status")
    public InquiryResponse updateStatus(
        @PathVariable UUID id,
        @Valid @RequestBody InquiryStatusRequest request
    ) {
        if (contentService != null) {
            return contentService.updateInquiryStatus(id, request.status(), request.version());
        }
        Inquiry inquiry = repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Inquiry not found"
            ));
        OptimisticLockValidator.assertMatchesIfProvided(
            Inquiry.class,
            id,
            request.version(),
            inquiry.getVersion()
        );
        inquiry.updateStatus(request.status());
        return InquiryResponse.from(repository.saveAndFlush(inquiry));
    }

    @PatchMapping("/api/admin/inquiries/{id}/notes")
    public InquiryResponse updateNotes(
        @PathVariable UUID id,
        @Valid @RequestBody InquiryNotesRequest request
    ) {
        if (contentService != null) {
            return contentService.updateInquiryNotes(id, request.internalNotes(), request.version());
        }
        Inquiry inquiry = repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Inquiry not found"
            ));
        OptimisticLockValidator.assertMatchesIfProvided(
            Inquiry.class,
            id,
            request.version(),
            inquiry.getVersion()
        );
        inquiry.updateInternalNotes(request.internalNotes());
        return InquiryResponse.from(repository.saveAndFlush(inquiry));
    }

    @DeleteMapping("/api/admin/inquiries/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        if (contentService != null) {
            contentService.deleteInquiry(id);
            return;
        }
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Inquiry not found"
            );
        }
        repository.deleteById(id);
    }

    int getTrackedBucketCount() {
        synchronized (rateLimitBuckets) {
            return rateLimitBuckets.size();
        }
    }

    private void enforceRateLimit(String clientKey) {
        Instant now = clock.instant();
        Instant cutoff = now.minus(rateLimitWindow);

        synchronized (rateLimitBuckets) {
            Deque<Instant> timestamps = rateLimitBuckets.get(clientKey);
            if (timestamps == null) {
                if (rateLimitBuckets.size() >= maxTrackedIps) {
                    evictExpiredOrOldest(cutoff);
                }
                timestamps = new ArrayDeque<>(maxSubmissionsPerWindow);
                rateLimitBuckets.put(clientKey, timestamps);
            }

            while (!timestamps.isEmpty() && !timestamps.peekFirst().isAfter(cutoff)) {
                timestamps.pollFirst();
            }

            if (timestamps.size() >= maxSubmissionsPerWindow) {
                Instant oldestInWindow = timestamps.peekFirst();
                long retryAfterSeconds = Math.max(
                    1L,
                    Duration.between(now, oldestInWindow.plus(rateLimitWindow)).toSeconds() + 1L
                );
                throw new RateLimitExceededException(
                    retryAfterSeconds,
                    "Too many inquiries submitted recently. Please wait a few minutes and try again."
                );
            }

            timestamps.addLast(now);
        }
    }

    private void evictExpiredOrOldest(Instant cutoff) {
        Iterator<Map.Entry<String, Deque<Instant>>> iterator = rateLimitBuckets.entrySet().iterator();
        while (iterator.hasNext()) {
            Deque<Instant> bucket = iterator.next().getValue();
            if (bucket.isEmpty() || !bucket.peekLast().isAfter(cutoff)) {
                iterator.remove();
            }
        }
        if (rateLimitBuckets.size() >= maxTrackedIps) {
            Iterator<Map.Entry<String, Deque<Instant>>> lruIterator = rateLimitBuckets.entrySet().iterator();
            if (lruIterator.hasNext()) {
                lruIterator.next();
                lruIterator.remove();
            }
        }
    }

    private String resolveClientKey(HttpServletRequest httpRequest) {
        if (httpRequest == null) {
            return "unknown";
        }
        // Relies on server.forward-headers-strategy=native so Tomcat resolves trusted proxy hops
        // instead of allowing clients to spoof X-Forwarded-For index 0.
        return httpRequest.getRemoteAddr() != null ? httpRequest.getRemoteAddr() : "unknown";
    }

    private static final class RateLimitExceededException extends ResponseStatusException {
        private final HttpHeaders headers;

        private RateLimitExceededException(long retryAfterSeconds, String reason) {
            super(HttpStatus.TOO_MANY_REQUESTS, reason);
            this.headers = new HttpHeaders();
            this.headers.set(HttpHeaders.RETRY_AFTER, String.valueOf(retryAfterSeconds));
        }

        @Override
        public HttpHeaders getHeaders() {
            return headers;
        }
    }
}
