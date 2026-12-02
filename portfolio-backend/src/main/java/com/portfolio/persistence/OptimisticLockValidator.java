package com.portfolio.persistence;

import org.springframework.orm.ObjectOptimisticLockingFailureException;

import java.util.Objects;
import java.util.UUID;

/**
 * Validates client-supplied optimistic lock versions on stateless REST updates before entity mutation.
 */
public final class OptimisticLockValidator {

    private OptimisticLockValidator() {}

    public static void assertMatchesIfProvided(
        Class<?> entityType,
        UUID id,
        Long expectedVersion,
        Long currentVersion
    ) {
        if (expectedVersion == null) {
            return;
        }
        long resolvedCurrent = currentVersion != null ? currentVersion : 0L;
        if (!Objects.equals(expectedVersion, resolvedCurrent)) {
            throw new ObjectOptimisticLockingFailureException(entityType, id);
        }
    }
}
