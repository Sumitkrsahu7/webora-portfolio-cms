package com.portfolio.persistence;

import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Transient;
import org.springframework.data.domain.Persistable;

import java.util.UUID;

/**
 * Shared Persistable<UUID> lifecycle support for entities with application-assigned UUID primary keys.
 * Prevents Spring Data JPA save() from treating newly constructed instances as detached merges and issuing
 * redundant pre-insert SELECT queries before INSERT.
 */
@MappedSuperclass
public abstract class AbstractPersistableEntity implements Persistable<UUID> {

    @Transient
    private boolean entityNew = true;

    @Override
    public boolean isNew() {
        return entityNew || getId() == null;
    }

    @PostPersist
    @PostLoad
    protected void markNotNew() {
        this.entityNew = false;
    }
}
