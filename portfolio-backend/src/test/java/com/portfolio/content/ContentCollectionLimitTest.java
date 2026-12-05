package com.portfolio.content;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

class ContentCollectionLimitTest {

    @Test
    void normalizeCollectionLimitReturnsDefaultAndValidBounds() {
        assertEquals(ContentManagementService.DEFAULT_COLLECTION_LIMIT,
            ContentManagementService.normalizeCollectionLimit(null));
        assertEquals(1, ContentManagementService.normalizeCollectionLimit(1));
        assertEquals(25, ContentManagementService.normalizeCollectionLimit(25));
        assertEquals(ContentManagementService.MAX_COLLECTION_LIMIT,
            ContentManagementService.normalizeCollectionLimit(ContentManagementService.MAX_COLLECTION_LIMIT));
    }

    @Test
    void normalizeCollectionLimitRejectsZeroNegativeAndOverMax() {
        for (int invalid : new int[]{0, -1, ContentManagementService.MAX_COLLECTION_LIMIT + 1}) {
            ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> ContentManagementService.normalizeCollectionLimit(invalid)
            );
            assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        }
    }
}
