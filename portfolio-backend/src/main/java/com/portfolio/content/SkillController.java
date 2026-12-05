package com.portfolio.content;

import com.portfolio.persistence.OptimisticLockValidator;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
public class SkillController {

    private final SkillRepository repository;
    private final ContentManagementService contentService;

    public SkillController(
        SkillRepository repository,
        ContentManagementService contentService
    ) {
        this.repository = repository;
        this.contentService = contentService;
    }

    @GetMapping("/api/public/skills")
    public List<SkillResponse> getPublicSkills(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findByPublishedTrueOrderByDisplayOrderAscNameAsc()
                .stream()
                .limit(boundedLimit)
                .map(SkillResponse::from)
                .toList()
        );
    }

    @GetMapping("/api/admin/skills")
    public List<SkillResponse> getAdminSkills(
        @RequestParam(required = false) Integer limit
    ) {
        int boundedLimit = ContentManagementService.normalizeCollectionLimit(limit);
        return contentService.executeReadOnly(() ->
            repository.findAllByOrderByDisplayOrderAscNameAsc()
                .stream()
                .limit(boundedLimit)
                .map(SkillResponse::from)
                .toList()
        );
    }

    @PostMapping("/api/admin/skills")
    @ResponseStatus(HttpStatus.CREATED)
    public SkillResponse createSkill(
        @Valid @RequestBody SkillRequest request
    ) {
        return contentService.executeWrite(() -> {
            Skill skill = Skill.create(UUID.randomUUID(), request);
            return SkillResponse.from(repository.save(skill));
        });
    }

    @PutMapping("/api/admin/skills/{id}")
    public SkillResponse updateSkill(
        @PathVariable UUID id,
        @Valid @RequestBody SkillRequest request
    ) {
        return contentService.executeWrite(() -> {
            Skill skill = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Skill not found"
                ));
            OptimisticLockValidator.assertMatchesIfProvided(
                Skill.class,
                id,
                request.version(),
                skill.getVersion()
            );

            skill.update(request);
            return SkillResponse.from(repository.saveAndFlush(skill));
        });
    }

    @DeleteMapping("/api/admin/skills/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSkill(@PathVariable UUID id) {
        contentService.executeWriteVoid(() -> {
            Skill skill = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Skill not found"
                ));

            repository.delete(skill);
        });
    }
}