package com.portfolio.project;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.portfolio.validation.OptionalSafeUrl;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public record ProjectRequest(
    @NotBlank
    @Size(max = 160)
    String title,

    @NotBlank
    @Size(max = 180)
    @Pattern(regexp = "[a-z0-9]+(?:-[a-z0-9]+)*",
             message = "Slug must contain lowercase letters, numbers and hyphens only")
    String slug,

    @NotBlank
    @Size(max = 320)
    String shortDescription,

    @Size(max = 50000)
    String fullDescription,

    @Size(max = 255)
    String category,

    @Size(max = 2048)
    @OptionalSafeUrl
    String thumbnailUrl,

    @Size(max = 2048)
    @OptionalSafeUrl(allowRelative = false)
    String liveUrl,

    @Size(max = 2048)
    @OptionalSafeUrl(allowRelative = false)
    String githubUrl,

    LocalDate startDate,
    LocalDate completionDate,
    boolean featured,
    ProjectStatus status,

    @Size(max = 30)
    Set<@NotBlank @Size(max = 255) String> technologies,

    @Valid
    @Size(max = 10)
    List<@NotNull(message = "Image entry must not be null") @Valid ProjectImageRequest> images,

    @JsonDeserialize(using = PresenceOptionalStringDeserializer.class)
    Optional<@Size(max = 160) String> clientName,

    @JsonDeserialize(using = PresenceOptionalStringDeserializer.class)
    Optional<@Size(max = 255) String> roleSummary,

    @JsonDeserialize(using = PresenceOptionalStringDeserializer.class)
    Optional<@Size(max = 10000) String> problemStatement,

    @JsonDeserialize(using = PresenceOptionalStringDeserializer.class)
    Optional<@Size(max = 10000) String> solutionSummary,

    @JsonDeserialize(using = PresenceOptionalStringDeserializer.class)
    Optional<@Size(max = 10000) String> outcomeMetrics,

    Long version
) {
    public ProjectRequest(
        String title,
        String slug,
        String shortDescription,
        String fullDescription,
        String category,
        String thumbnailUrl,
        String liveUrl,
        String githubUrl,
        LocalDate startDate,
        LocalDate completionDate,
        boolean featured,
        ProjectStatus status,
        Set<String> technologies,
        List<ProjectImageRequest> images
    ) {
        this(
            title, slug, shortDescription, fullDescription, category,
            thumbnailUrl, liveUrl, githubUrl, startDate, completionDate,
            featured, status, technologies, images,
            null, null, null, null, null, null
        );
    }

    public ProjectRequest(
        String title,
        String slug,
        String shortDescription,
        String fullDescription,
        String category,
        String thumbnailUrl,
        String liveUrl,
        String githubUrl,
        LocalDate startDate,
        LocalDate completionDate,
        boolean featured,
        ProjectStatus status,
        Set<String> technologies,
        List<ProjectImageRequest> images,
        Optional<String> clientName,
        Optional<String> roleSummary,
        Optional<String> problemStatement,
        Optional<String> solutionSummary,
        Optional<String> outcomeMetrics
    ) {
        this(
            title, slug, shortDescription, fullDescription, category,
            thumbnailUrl, liveUrl, githubUrl, startDate, completionDate,
            featured, status, technologies, images,
            clientName, roleSummary, problemStatement, solutionSummary, outcomeMetrics, null
        );
    }
}
