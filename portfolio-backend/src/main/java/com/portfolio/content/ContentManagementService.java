package com.portfolio.content;

import com.portfolio.persistence.OptimisticLockValidator;
import com.portfolio.storage.MediaAssetLifecycleService;
import com.portfolio.storage.MediaCleanupRequestedEvent;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.function.Supplier;

/**
 * Narrowly scoped service providing atomic transaction boundaries and post-commit media cleanup
 * for multi-step CMS content operations.
 */
@Service
public class ContentManagementService {

    public static final int DEFAULT_COLLECTION_LIMIT = 100;
    public static final int MAX_COLLECTION_LIMIT = 200;

    public static int normalizeCollectionLimit(@Nullable Integer limit) {
        if (limit == null) {
            return DEFAULT_COLLECTION_LIMIT;
        }
        if (limit < 1 || limit > MAX_COLLECTION_LIMIT) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "limit must be between 1 and " + MAX_COLLECTION_LIMIT
            );
        }
        return limit;
    }

    private final SiteProfileRepository siteProfileRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final TestimonialRepository testimonialRepository;
    private final ServiceRepository serviceRepository;
    private final PricingPackageRepository pricingPackageRepository;
    private final InquiryRepository inquiryRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final MediaAssetLifecycleService mediaAssetLifecycleService;

    public ContentManagementService(
        SiteProfileRepository siteProfileRepository,
        TeamMemberRepository teamMemberRepository,
        TestimonialRepository testimonialRepository,
        ServiceRepository serviceRepository,
        PricingPackageRepository pricingPackageRepository,
        InquiryRepository inquiryRepository,
        ApplicationEventPublisher eventPublisher
    ) {
        this(
            siteProfileRepository,
            teamMemberRepository,
            testimonialRepository,
            serviceRepository,
            pricingPackageRepository,
            inquiryRepository,
            eventPublisher,
            null
        );
    }

    @Autowired
    public ContentManagementService(
        SiteProfileRepository siteProfileRepository,
        TeamMemberRepository teamMemberRepository,
        TestimonialRepository testimonialRepository,
        ServiceRepository serviceRepository,
        PricingPackageRepository pricingPackageRepository,
        InquiryRepository inquiryRepository,
        ApplicationEventPublisher eventPublisher,
        @Nullable MediaAssetLifecycleService mediaAssetLifecycleService
    ) {
        this.siteProfileRepository = siteProfileRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.testimonialRepository = testimonialRepository;
        this.serviceRepository = serviceRepository;
        this.pricingPackageRepository = pricingPackageRepository;
        this.inquiryRepository = inquiryRepository;
        this.eventPublisher = eventPublisher;
        this.mediaAssetLifecycleService = mediaAssetLifecycleService;
    }

    @Transactional
    public <T> T executeWrite(Supplier<T> operation) {
        return operation.get();
    }

    @Transactional
    public void executeWriteVoid(Runnable operation) {
        operation.run();
    }

    @Transactional(readOnly = true)
    public <T> T executeReadOnly(Supplier<T> operation) {
        return operation.get();
    }

    // --- SiteProfile (media-backed singleton) ---

    @Transactional(readOnly = true)
    public SiteProfileResponse getProfile(UUID profileId) {
        return siteProfileRepository.findById(profileId)
            .map(SiteProfileResponse::from)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Website profile has not been configured"
            ));
    }

    @Transactional
    public SiteProfileResponse updateProfile(UUID profileId, SiteProfileRequest request) {
        SiteProfile existing = siteProfileRepository.findById(profileId).orElse(null);
        Set<String> previousUrls = new LinkedHashSet<>();
        if (existing != null) {
            OptimisticLockValidator.assertMatchesIfProvided(
                SiteProfile.class,
                profileId,
                request.version(),
                existing.getVersion()
            );
            addIfNonBlank(previousUrls, existing.getAvatarUrl());
            addIfNonBlank(previousUrls, existing.getResumeUrl());
            addIfNonBlank(previousUrls, existing.getLogoUrl());
            existing.update(request);
        } else {
            existing = SiteProfile.create(profileId, request);
        }

        Set<String> retainedUrls = new LinkedHashSet<>();
        addIfNonBlank(retainedUrls, existing.getAvatarUrl());
        addIfNonBlank(retainedUrls, existing.getResumeUrl());
        addIfNonBlank(retainedUrls, existing.getLogoUrl());
        pinMediaIfSupported(retainedUrls);

        SiteProfile saved = siteProfileRepository.saveAndFlush(existing);

        previousUrls.removeAll(retainedUrls);
        publishCleanup(previousUrls);

        return SiteProfileResponse.from(saved);
    }

    // --- TeamMember (media-backed) ---

    @Transactional
    public TeamMemberResponse createTeamMember(TeamMemberRequest request) {
        TeamMember member = TeamMember.create(UUID.randomUUID(), request);
        Set<String> urls = new LinkedHashSet<>();
        addIfNonBlank(urls, member.getAvatarUrl());
        pinMediaIfSupported(urls);
        return TeamMemberResponse.from(teamMemberRepository.save(member));
    }

    @Transactional
    public TeamMemberResponse updateTeamMember(UUID id, TeamMemberRequest request) {
        TeamMember member = teamMemberRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Team member not found"
            ));
        OptimisticLockValidator.assertMatchesIfProvided(
            TeamMember.class,
            id,
            request.version(),
            member.getVersion()
        );

        Set<String> previousUrls = new LinkedHashSet<>();
        addIfNonBlank(previousUrls, member.getAvatarUrl());

        member.update(request);
        Set<String> retainedUrls = new LinkedHashSet<>();
        addIfNonBlank(retainedUrls, member.getAvatarUrl());
        pinMediaIfSupported(retainedUrls);

        TeamMember saved = teamMemberRepository.saveAndFlush(member);

        previousUrls.removeAll(retainedUrls);
        publishCleanup(previousUrls);

        return TeamMemberResponse.from(saved);
    }

    @Transactional
    public void deleteTeamMember(UUID id) {
        TeamMember member = teamMemberRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Team member not found"
            ));

        Set<String> removedUrls = new LinkedHashSet<>();
        addIfNonBlank(removedUrls, member.getAvatarUrl());
        teamMemberRepository.delete(member);
        publishCleanup(removedUrls);
    }

    // --- Testimonial (media-backed) ---

    @Transactional
    public TestimonialResponse createTestimonial(TestimonialRequest request) {
        Testimonial item = Testimonial.create(UUID.randomUUID(), request);
        Set<String> urls = new LinkedHashSet<>();
        addIfNonBlank(urls, item.getAvatarUrl());
        addIfNonBlank(urls, item.getThumbnailUrl());
        pinMediaIfSupported(urls);
        return TestimonialResponse.from(testimonialRepository.save(item));
    }

    @Transactional
    public TestimonialResponse updateTestimonial(UUID id, TestimonialRequest request) {
        Testimonial item = testimonialRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Testimonial not found"
            ));
        OptimisticLockValidator.assertMatchesIfProvided(
            Testimonial.class,
            id,
            request.version(),
            item.getVersion()
        );

        Set<String> previousUrls = new LinkedHashSet<>();
        addIfNonBlank(previousUrls, item.getAvatarUrl());
        addIfNonBlank(previousUrls, item.getThumbnailUrl());

        item.update(request);
        Set<String> retainedUrls = new LinkedHashSet<>();
        addIfNonBlank(retainedUrls, item.getAvatarUrl());
        addIfNonBlank(retainedUrls, item.getThumbnailUrl());
        pinMediaIfSupported(retainedUrls);

        Testimonial saved = testimonialRepository.saveAndFlush(item);

        previousUrls.removeAll(retainedUrls);
        publishCleanup(previousUrls);

        return TestimonialResponse.from(saved);
    }

    @Transactional
    public void deleteTestimonial(UUID id) {
        Testimonial item = testimonialRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Testimonial not found"
            ));

        Set<String> removedUrls = new LinkedHashSet<>();
        addIfNonBlank(removedUrls, item.getAvatarUrl());
        addIfNonBlank(removedUrls, item.getThumbnailUrl());
        testimonialRepository.delete(item);
        publishCleanup(removedUrls);
    }

    // --- Services (slug resolution + write) ---

    @Transactional
    public ServiceResponse createService(ServiceRequest request) {
        UUID id = UUID.randomUUID();
        String slug = resolveUniqueServiceSlug(request.slug(), request.title(), id);
        ServiceItem item = ServiceItem.create(id, request, slug);
        return ServiceResponse.from(serviceRepository.save(item));
    }

    @Transactional
    public ServiceResponse updateService(UUID id, ServiceRequest request) {
        ServiceItem item = serviceRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Service not found"
            ));
        OptimisticLockValidator.assertMatchesIfProvided(
            ServiceItem.class,
            id,
            request.version(),
            item.getVersion()
        );
        String slug = resolveUniqueServiceSlug(request.slug(), request.title(), id);
        item.update(request, slug);
        return ServiceResponse.from(serviceRepository.saveAndFlush(item));
    }

    @Transactional
    public void deleteService(UUID id) {
        ServiceItem item = serviceRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Service not found"
            ));
        serviceRepository.delete(item);
    }

    // --- Pricing Packages (slug resolution + write) ---

    @Transactional
    public PricingPackageResponse createPricingPackage(PricingPackageRequest request) {
        UUID id = UUID.randomUUID();
        String slug = resolveUniquePackageSlug(request.slug(), request.name(), id);
        PricingPackage pkg = PricingPackage.create(id, request, slug);
        return PricingPackageResponse.from(pricingPackageRepository.save(pkg));
    }

    @Transactional
    public PricingPackageResponse updatePricingPackage(UUID id, PricingPackageRequest request) {
        PricingPackage pkg = pricingPackageRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Pricing package not found"
            ));
        OptimisticLockValidator.assertMatchesIfProvided(
            PricingPackage.class,
            id,
            request.version(),
            pkg.getVersion()
        );
        String slug = resolveUniquePackageSlug(request.slug(), request.name(), id);
        pkg.update(request, slug);
        return PricingPackageResponse.from(pricingPackageRepository.saveAndFlush(pkg));
    }

    @Transactional
    public void deletePricingPackage(UUID id) {
        PricingPackage pkg = pricingPackageRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Pricing package not found"
            ));
        pricingPackageRepository.delete(pkg);
    }

    // --- Inquiries ---

    @Transactional
    public Inquiry saveInquiry(Inquiry inquiry) {
        return inquiryRepository.save(inquiry);
    }

    @Transactional(readOnly = true)
    public List<InquiryResponse> getAllInquiries() {
        return inquiryRepository.findAllByOrderByCreatedAtDesc()
            .stream()
            .map(InquiryResponse::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public Page<InquiryResponse> getInquiriesPage(
        String status,
        String inquiryType,
        String search,
        Pageable pageable
    ) {
        String normalizedStatus = normalizeInquiryStatusFilter(status);
        String normalizedType = normalizeInquiryTypeFilter(inquiryType);
        String searchPattern = buildLikePattern(search);
        return inquiryRepository
            .searchAdminInquiries(normalizedStatus, normalizedType, searchPattern, pageable)
            .map(InquiryResponse::from);
    }

    @Transactional(readOnly = true)
    public InquirySummaryResponse getInquirySummary() {
        List<Object[]> rows = inquiryRepository.summarizeCounts();
        if (rows == null || rows.isEmpty()) {
            return InquirySummaryResponse.empty();
        }
        Object[] row = rows.get(0);
        if (row == null || row.length < 5) {
            return InquirySummaryResponse.empty();
        }
        return new InquirySummaryResponse(
            asLong(row[0]),
            asLong(row[1]),
            asLong(row[2]),
            asLong(row[3]),
            asLong(row[4])
        );
    }

    static String normalizeInquiryStatusFilter(String status) {
        if (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status.trim())) {
            return null;
        }
        String normalized = status.trim().toUpperCase(Locale.ROOT);
        if (!"NEW".equals(normalized) && !"READ".equals(normalized) && !"REPLIED".equals(normalized)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Status filter must be NEW, READ, or REPLIED"
            );
        }
        return normalized;
    }

    static String normalizeInquiryTypeFilter(String inquiryType) {
        if (inquiryType == null || inquiryType.isBlank() || "ALL".equalsIgnoreCase(inquiryType.trim())) {
            return null;
        }
        String normalized = inquiryType.trim().toUpperCase(Locale.ROOT);
        if (!"GENERAL".equals(normalized) && !"QUOTE".equals(normalized)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Inquiry type filter must be GENERAL or QUOTE"
            );
        }
        return normalized;
    }

    static String buildLikePattern(String rawSearch) {
        if (rawSearch == null || rawSearch.isBlank()) {
            return null;
        }
        String escaped = rawSearch.trim()
            .toLowerCase(Locale.ROOT)
            .replace("!", "!!")
            .replace("%", "!%")
            .replace("_", "!_");
        return "%" + escaped + "%";
    }

    private static long asLong(Object value) {
        return value instanceof Number n ? n.longValue() : 0L;
    }

    @Transactional
    public InquiryResponse updateInquiryStatus(UUID id, String status) {
        return updateInquiryStatus(id, status, null);
    }

    @Transactional
    public InquiryResponse updateInquiryStatus(UUID id, String status, Long expectedVersion) {
        Inquiry inquiry = inquiryRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Inquiry not found"
            ));
        OptimisticLockValidator.assertMatchesIfProvided(
            Inquiry.class,
            id,
            expectedVersion,
            inquiry.getVersion()
        );
        inquiry.updateStatus(status);
        return InquiryResponse.from(inquiryRepository.saveAndFlush(inquiry));
    }

    @Transactional
    public InquiryResponse updateInquiryNotes(UUID id, String internalNotes) {
        return updateInquiryNotes(id, internalNotes, null);
    }

    @Transactional
    public InquiryResponse updateInquiryNotes(UUID id, String internalNotes, Long expectedVersion) {
        Inquiry inquiry = inquiryRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Inquiry not found"
            ));
        OptimisticLockValidator.assertMatchesIfProvided(
            Inquiry.class,
            id,
            expectedVersion,
            inquiry.getVersion()
        );
        inquiry.updateInternalNotes(internalNotes);
        return InquiryResponse.from(inquiryRepository.saveAndFlush(inquiry));
    }

    @Transactional
    public void deleteInquiry(UUID id) {
        Inquiry inquiry = inquiryRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Inquiry not found"
            ));
        inquiryRepository.delete(inquiry);
    }

    private String resolveUniqueServiceSlug(String requestedSlug, String title, UUID selfId) {
        String base = (requestedSlug != null && !requestedSlug.isBlank())
            ? requestedSlug.trim()
            : title.trim()
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");

        if (base.isEmpty()) {
            base = "service-" + selfId.toString().substring(0, 8);
        }

        if (serviceRepository.existsBySlugIgnoreCaseAndIdNot(base, selfId)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "A service with slug '" + base + "' already exists."
            );
        }
        return base;
    }

    private String resolveUniquePackageSlug(String requestedSlug, String name, UUID selfId) {
        String base = (requestedSlug != null && !requestedSlug.isBlank())
            ? requestedSlug.trim()
            : name.trim()
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");

        if (base.isEmpty()) {
            base = "package-" + selfId.toString().substring(0, 8);
        }
        if (pricingPackageRepository.existsBySlugIgnoreCaseAndIdNot(base, selfId)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "A pricing package with slug '" + base + "' already exists."
            );
        }
        return base;
    }

    private void addIfNonBlank(Collection<String> target, String value) {
        if (value != null && !value.isBlank()) {
            target.add(value.trim());
        }
    }

    private void publishCleanup(Set<String> candidateUrls) {
        if (eventPublisher != null && !candidateUrls.isEmpty()) {
            eventPublisher.publishEvent(new MediaCleanupRequestedEvent(candidateUrls));
        }
    }

    private void pinMediaIfSupported(Collection<String> urls) {
        if (mediaAssetLifecycleService != null && urls != null && !urls.isEmpty()) {
            mediaAssetLifecycleService.pinAssetsForCurrentTransaction(urls);
        }
    }
}
