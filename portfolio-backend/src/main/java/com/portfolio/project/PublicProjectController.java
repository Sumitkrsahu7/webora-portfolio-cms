
package com.portfolio.project;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/public/projects")
public class PublicProjectController {

    private final ProjectService projectService;

    public PublicProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    // Public: Get published projects summary list (bounded)
    @GetMapping
    public List<ProjectResponse> all() {
        return projectService.getPublishedProjects();
    }

    // Public: Get paginated published projects with optional category filter
    @GetMapping("/paged")
    public Page<ProjectResponse> paged(
        @RequestParam(required = false) String category,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "12") int size
    ) {
        if (page < 0 || size < 1 || size > 50) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid pagination parameters"
            );
        }
        return projectService.getPublishedProjectsPaged(category, PageRequest.of(page, size));
    }

    // Public: Get featured published projects
    @GetMapping("/featured")
    public List<ProjectResponse> featured() {
        return projectService.getFeaturedProjects();
    }

    // Public: Get a published project by slug
    @GetMapping("/{slug}")
    public ProjectResponse bySlug(@PathVariable String slug) {
        return projectService.getPublishedProjectBySlug(slug);
    }
}
