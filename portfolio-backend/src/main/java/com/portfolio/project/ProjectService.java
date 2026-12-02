
package com.portfolio.project;

import com.portfolio.persistence.OptimisticLockValidator;
import com.portfolio.storage.MediaAssetLifecycleService;
import com.portfolio.storage.MediaCleanupRequestedEvent;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Service
public class ProjectService {

    private final ProjectRepository repository;
    private final ApplicationEventPublisher eventPublisher;
    private final MediaAssetLifecycleService mediaAssetLifecycleService;

    public ProjectService(ProjectRepository repository) {
        this(repository, null, null);
    }

    public ProjectService(
        ProjectRepository repository,
        @Nullable ApplicationEventPublisher eventPublisher
    ) {
        this(repository, eventPublisher, null);
    }

    @Autowired
    public ProjectService(
        ProjectRepository repository,
        @Nullable ApplicationEventPublisher eventPublisher,
        @Nullable MediaAssetLifecycleService mediaAssetLifecycleService
    ) {
        this.repository = repository;
        this.eventPublisher = eventPublisher;
        this.mediaAssetLifecycleService = mediaAssetLifecycleService;
    }

    // Admin: Create a project
    @Transactional
    public ProjectResponse create(ProjectRequest request) {
        String slug = normalizeSlug(request.slug());

        if (repository.existsBySlug(slug)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Project slug already exists"
            );
        }

        Project project = new Project();
        applyRequest(project, request, slug);
        pinMediaIfSupported(collectMediaUrls(project));

        return ProjectResponse.from(repository.save(project));
    }

    // Admin: Update a project
    @Transactional
    public ProjectResponse update(UUID id, ProjectRequest request) {
        Project project = getProject(id);
        OptimisticLockValidator.assertMatchesIfProvided(
            Project.class,
            id,
            request.version(),
            project.getVersion()
        );
        String slug = normalizeSlug(request.slug());

        if (repository.existsBySlugAndIdNot(slug, id)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Project slug already exists"
            );
        }

        Set<String> previousUrls = collectMediaUrls(project);
        applyRequest(project, request, slug);
        Set<String> retainedUrls = collectMediaUrls(project);
        pinMediaIfSupported(retainedUrls);

        Project saved = repository.saveAndFlush(project);

        previousUrls.removeAll(retainedUrls);
        publishCleanupIfNeeded(previousUrls);

        return ProjectResponse.from(saved);
    }

    // Admin: Get all projects with pagination and optional status filter
    @Transactional(readOnly = true)
    public Page<ProjectResponse> getAll(
        ProjectStatus status,
        Pageable pageable
    ) {
        Page<Project> projects = status == null
            ? repository.findAllByOrderByCreatedAtDesc(pageable)
            : repository.findAllByStatusOrderByCreatedAtDesc(
                status,
                pageable
            );

        return projects.map(ProjectResponse::from);
    }

    private static final int PUBLIC_PROJECTS_LIST_CAP = 100;

    // Public: Get all published projects using lightweight projection + single batch tech lookup
    @Transactional(readOnly = true)
    public List<ProjectResponse> getPublishedProjects() {
        List<ProjectSummaryProjection> summaries =
            repository.findSummaryByStatus(
                ProjectStatus.PUBLISHED,
                PageRequest.of(0, PUBLIC_PROJECTS_LIST_CAP)
            );
        return toSummaryResponses(summaries);
    }

    // Public: Get paginated published projects with optional category filter
    @Transactional(readOnly = true)
    public Page<ProjectResponse> getPublishedProjectsPaged(String category, Pageable pageable) {
        String normalizedCategory = (category == null || category.isBlank())
            ? null
            : category.trim().toLowerCase(Locale.ROOT);
        Page<ProjectSummaryProjection> page =
            repository.findPagedSummaryByStatusAndCategory(
                ProjectStatus.PUBLISHED,
                normalizedCategory,
                pageable
            );
        List<ProjectResponse> content = toSummaryResponses(page.getContent());
        return new PageImpl<>(content, page.getPageable(), page.getTotalElements());
    }

    // Public: Get up to six featured published projects using SQL paging + single batch tech lookup
    @Transactional(readOnly = true)
    public List<ProjectResponse> getFeaturedProjects() {
        List<ProjectSummaryProjection> summaries =
            repository.findFeaturedSummaryByStatus(
                ProjectStatus.PUBLISHED,
                PageRequest.of(0, 6)
            );
        return toSummaryResponses(summaries);
    }

    private List<ProjectResponse> toSummaryResponses(List<ProjectSummaryProjection> summaries) {
        if (summaries.isEmpty()) {
            return List.of();
        }

        List<UUID> ids = summaries.stream()
            .map(ProjectSummaryProjection::getId)
            .toList();

        Map<UUID, Set<String>> techByProject = new LinkedHashMap<>();
        for (Object[] row : repository.findTechnologiesByProjectIds(ids)) {
            UUID projectId = (UUID) row[0];
            String tech = (String) row[1];
            techByProject.computeIfAbsent(projectId, ignored -> new LinkedHashSet<>()).add(tech);
        }

        return summaries.stream()
            .map(s -> new ProjectResponse(
                s.getId(),
                s.getTitle(),
                s.getSlug(),
                s.getShortDescription(),
                null,
                s.getCategory(),
                s.getThumbnailUrl(),
                s.getLiveUrl(),
                s.getGithubUrl(),
                s.getStartDate(),
                s.getCompletionDate(),
                s.getClientName(),
                s.getRoleSummary(),
                s.getProblemStatement(),
                null,
                null,
                s.isFeatured(),
                s.getStatus().name(),
                Set.copyOf(techByProject.getOrDefault(s.getId(), Set.of())),
                List.of(),
                s.getCreatedAt(),
                s.getUpdatedAt(),
                null
            ))
            .toList();
    }

    // Public: Get a published project by slug
    @Transactional(readOnly = true)
    public ProjectResponse getPublishedProjectBySlug(String slug) {
        return repository.findBySlugAndStatus(
                slug,
                ProjectStatus.PUBLISHED
            )
            .map(ProjectResponse::from)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Project not found"
            ));
    }

    // Admin: Get a project by ID
    @Transactional(readOnly = true)
    public ProjectResponse getById(UUID id) {
        return ProjectResponse.from(getProject(id));
    }

    // Admin: Get a project by slug, regardless of publication status
    @Transactional(readOnly = true)
    public ProjectResponse getBySlug(String slug) {
        return repository.findBySlug(slug)
            .map(ProjectResponse::from)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Project not found"
            ));
    }

    // Admin: Change project publication status
    @Transactional
    public ProjectResponse changeStatus(UUID id, ProjectStatus status) {
        return changeStatus(id, status, null);
    }

    @Transactional
    public ProjectResponse changeStatus(UUID id, ProjectStatus status, Long expectedVersion) {
        if (status == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Status is required"
            );
        }

        Project project = getProject(id);
        OptimisticLockValidator.assertMatchesIfProvided(
            Project.class,
            id,
            expectedVersion,
            project.getVersion()
        );

        // Copy technologies before update() clears the existing collection.
        var technologies = new LinkedHashSet<>(project.getTechnologies());

        project.update(
            project.getTitle(),
            project.getSlug(),
            project.getShortDescription(),
            project.getFullDescription(),
            project.getCategory(),
            project.getThumbnailUrl(),
            project.getLiveUrl(),
            project.getGithubUrl(),
            project.getStartDate(),
            project.getCompletionDate(),
            project.isFeatured(),
            status,
            technologies
        );

        return ProjectResponse.from(repository.saveAndFlush(project));
    }

    // Admin: Delete a project
    @Transactional
    public void delete(UUID id) {
        Project project = getProject(id);
        Set<String> mediaUrls = collectMediaUrls(project);
        repository.delete(project);
        publishCleanupIfNeeded(mediaUrls);
    }

    private Set<String> collectMediaUrls(Project project) {
        Set<String> urls = new LinkedHashSet<>();
        addIfNonBlank(urls, project.getThumbnailUrl());
        if (project.getImages() != null) {
            for (ProjectImage image : project.getImages()) {
                if (image != null) {
                    addIfNonBlank(urls, image.getImageUrl());
                }
            }
        }
        return urls;
    }

    private void addIfNonBlank(Collection<String> target, String value) {
        if (value != null && !value.isBlank()) {
            target.add(value.trim());
        }
    }

    private void publishCleanupIfNeeded(Set<String> candidateUrls) {
        if (eventPublisher != null && candidateUrls != null && !candidateUrls.isEmpty()) {
            eventPublisher.publishEvent(new MediaCleanupRequestedEvent(candidateUrls));
        }
    }

    private void pinMediaIfSupported(Collection<String> urls) {
        if (mediaAssetLifecycleService != null && urls != null && !urls.isEmpty()) {
            mediaAssetLifecycleService.pinAssetsForCurrentTransaction(urls);
        }
    }

    // Internal: Find a project by ID
    private Project getProject(UUID id) {
        return repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Project not found"
            ));
    }

    // Internal: Apply request data to a project
    private void applyRequest(
        Project project,
        ProjectRequest request,
        String slug
    ) {
        ProjectStatus status = request.status() == null
            ? ProjectStatus.DRAFT
            : request.status();

        project.update(
            request.title().trim(),
            slug,
            request.shortDescription().trim(),
            request.fullDescription(),
            request.category(),
            request.thumbnailUrl(),
            request.liveUrl(),
            request.githubUrl(),
            request.startDate(),
            request.completionDate(),
            request.featured(),
            status,
            request.technologies()
        );

        project.updateCaseStudy(
            resolveOptionalText(request.clientName(), project.getClientName()),
            resolveOptionalText(request.roleSummary(), project.getRoleSummary()),
            resolveOptionalText(request.problemStatement(), project.getProblemStatement()),
            resolveOptionalText(request.solutionSummary(), project.getSolutionSummary()),
            resolveOptionalText(request.outcomeMetrics(), project.getOutcomeMetrics())
        );

        if (request.images() != null) {
            project.replaceImages(
                request.images().stream()
                    .map(image -> new ProjectImage(
                        image.imageUrl(),
                        image.altText(),
                        image.displayOrder()
                    ))
                    .toList()
            );
        }
    }

    // Preserves existingValue when field is omitted (null Optional),
    // clears to null when explicitly null/blank, or trims and updates when present.
    private String resolveOptionalText(Optional<String> incoming, String existingValue) {
        if (incoming == null) {
            return existingValue;
        }
        return incoming
            .map(String::trim)
            .filter(value -> !value.isEmpty())
            .orElse(null);
    }

    // Internal: Normalize project slug
    private String normalizeSlug(String slug) {
        return slug.trim().toLowerCase(Locale.ROOT);
    }
}
