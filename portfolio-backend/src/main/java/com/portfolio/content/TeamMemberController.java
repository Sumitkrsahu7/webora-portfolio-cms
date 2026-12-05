package com.portfolio.content;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
public class TeamMemberController {

    private final TeamMemberRepository repository;
    private final ContentManagementService contentService;

    public TeamMemberController(
        TeamMemberRepository repository,
        ContentManagementService contentService
    ) {
        this.repository = repository;
        this.contentService = contentService;
    }

    @GetMapping("/api/public/team")
    public List<TeamMemberResponse> getPublicTeam(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findByPublishedTrueOrderByDisplayOrderAscNameAsc()
                .stream()
                .limit(boundedLimit)
                .map(TeamMemberResponse::from)
                .toList()
        );
    }

    @GetMapping("/api/admin/team")
    public List<TeamMemberResponse> getAdminTeam(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findAllByOrderByDisplayOrderAscNameAsc()
                .stream()
                .limit(boundedLimit)
                .map(TeamMemberResponse::from)
                .toList()
        );
    }

    @PostMapping("/api/admin/team")
    @ResponseStatus(HttpStatus.CREATED)
    public TeamMemberResponse createTeamMember(
        @Valid @RequestBody TeamMemberRequest request
    ) {
        return contentService.createTeamMember(request);
    }

    @PutMapping("/api/admin/team/{id}")
    public TeamMemberResponse updateTeamMember(
        @PathVariable UUID id,
        @Valid @RequestBody TeamMemberRequest request
    ) {
        return contentService.updateTeamMember(id, request);
    }

    @DeleteMapping("/api/admin/team/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTeamMember(@PathVariable UUID id) {
        contentService.deleteTeamMember(id);
    }
}
