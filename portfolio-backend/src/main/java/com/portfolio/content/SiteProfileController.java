
package com.portfolio.content;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@RestController
public class SiteProfileController {

    private static final UUID PROFILE_ID =
        UUID.fromString("00000000-0000-0000-0000-000000000001");

    private final ContentManagementService contentService;

    public SiteProfileController(ContentManagementService contentService) {
        this.contentService = contentService;
    }

    @GetMapping("/api/public/profile")
    public SiteProfileResponse getPublicProfile() {
        return contentService.getProfile(PROFILE_ID);
    }

    @GetMapping("/api/admin/profile")
    public SiteProfileResponse getAdminProfile() {
        return contentService.getProfile(PROFILE_ID);
    }

    @PutMapping("/api/admin/profile")
    public SiteProfileResponse updateProfile(
        @Valid @RequestBody SiteProfileRequest request
    ) {
        return contentService.updateProfile(PROFILE_ID, request);
    }
}
