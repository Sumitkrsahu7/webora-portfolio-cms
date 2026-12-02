package com.portfolio.storage;

import java.util.Set;

/**
 * Domain event published inside a database transaction whenever content updates or deletions
 * remove references to stored media URLs, triggering post-commit orphan verification and cleanup.
 */
public record MediaCleanupRequestedEvent(Set<String> candidateUrls) {

    public MediaCleanupRequestedEvent {
        candidateUrls = candidateUrls == null ? Set.of() : Set.copyOf(candidateUrls);
    }
}
