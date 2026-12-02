package com.portfolio.storage;

import com.portfolio.content.SiteProfileRepository;
import com.portfolio.content.TeamMemberRepository;
import com.portfolio.content.TestimonialRepository;
import com.portfolio.project.ProjectRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Coordinates safe post-commit cleanup of WEBORA-managed media assets.
 *
 * Concurrency & scope guarantees:
 * - Assets are checked against database references in a fresh read-only transaction strictly AFTER
 *   the triggering transaction commits.
 * - Within a single backend JVM, per-asset striped locks combined with transaction-scoped asset
 *   reference claims (released on TransactionSynchronization.afterCompletion) serialize
 *   check-then-delete cleanup against concurrent content writes attaching the same asset.
 * - Multi-instance deployments (or out-of-band DB writes) do not share in-JVM claims or locks;
 *   preventing cross-replica check-then-delete races requires a shared store or database outbox.
 */
@Service
public class MediaAssetLifecycleService {

    private static final Logger log = LoggerFactory.getLogger(MediaAssetLifecycleService.class);
    private static final int LOCK_STRIPE_COUNT = 256;

    private final ImageStorageService imageStorageService;
    private final ProjectRepository projectRepository;
    private final SiteProfileRepository siteProfileRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final TestimonialRepository testimonialRepository;
    private final TransactionTemplate readOnlyRequiresNewTx;
    private final Object[] assetLockStripes;
    private final ConcurrentHashMap<String, AtomicInteger> activeTransactionPins = new ConcurrentHashMap<>();

    public MediaAssetLifecycleService(
        ImageStorageService imageStorageService,
        ProjectRepository projectRepository,
        SiteProfileRepository siteProfileRepository,
        TeamMemberRepository teamMemberRepository,
        TestimonialRepository testimonialRepository
    ) {
        this(
            imageStorageService,
            projectRepository,
            siteProfileRepository,
            teamMemberRepository,
            testimonialRepository,
            null
        );
    }

    @Autowired
    public MediaAssetLifecycleService(
        ImageStorageService imageStorageService,
        ProjectRepository projectRepository,
        SiteProfileRepository siteProfileRepository,
        TeamMemberRepository teamMemberRepository,
        TestimonialRepository testimonialRepository,
        @Nullable PlatformTransactionManager transactionManager
    ) {
        this.imageStorageService = imageStorageService;
        this.projectRepository = projectRepository;
        this.siteProfileRepository = siteProfileRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.testimonialRepository = testimonialRepository;
        if (transactionManager != null) {
            TransactionTemplate template = new TransactionTemplate(transactionManager);
            template.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
            template.setReadOnly(true);
            this.readOnlyRequiresNewTx = template;
        } else {
            this.readOnlyRequiresNewTx = null;
        }
        this.assetLockStripes = new Object[LOCK_STRIPE_COUNT];
        for (int i = 0; i < LOCK_STRIPE_COUNT; i++) {
            this.assetLockStripes[i] = new Object();
        }
    }

    @Transactional(readOnly = true)
    public boolean isManagedAssetReferenced(String assetIdentifier) {
        if (assetIdentifier == null || assetIdentifier.isBlank()) {
            return false;
        }
        String trimmed = assetIdentifier.trim();
        return queryIsManagedAssetReferenced(trimmed);
    }

    /**
     * Registers in-flight managed asset references on the active Spring transaction so concurrent
     * post-commit or manual cleanup checks in this JVM cannot delete the asset before commit finishes.
     */
    public void pinAssetsForCurrentTransaction(Collection<String> urls) {
        if (urls == null || urls.isEmpty() || !TransactionSynchronizationManager.isSynchronizationActive()) {
            return;
        }

        Set<String> managedIds = new LinkedHashSet<>();
        for (String url : urls) {
            imageStorageService.extractManagedAssetId(url).ifPresent(managedIds::add);
        }
        if (managedIds.isEmpty()) {
            return;
        }

        for (String assetId : managedIds) {
            synchronized (lockForAsset(assetId)) {
                activeTransactionPins
                    .computeIfAbsent(assetId, ignored -> new AtomicInteger(0))
                    .incrementAndGet();
            }
        }

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                releasePins(managedIds);
            }
        });
    }

    /**
     * Atomically verifies inside this JVM that an uploaded asset is neither pinned by an in-flight
     * transaction nor referenced in the database before deleting it.
     */
    public void deleteManagedAssetIfUnreferenced(String assetIdentifier) {
        String trimmed = assetIdentifier == null ? "" : assetIdentifier.trim();
        if (trimmed.isEmpty()) {
            imageStorageService.delete(assetIdentifier);
            return;
        }

        synchronized (lockForAsset(trimmed)) {
            if (isAssetPinnedOrReferenced(trimmed)) {
                throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete image while it is referenced by published or draft content."
                );
            }
            imageStorageService.delete(trimmed);
        }
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = false)
    public void onMediaCleanupRequested(MediaCleanupRequestedEvent event) {
        if (event == null || event.candidateUrls().isEmpty()) {
            return;
        }

        Set<String> uniqueAssetIds = new LinkedHashSet<>();
        for (String url : event.candidateUrls()) {
            Optional<String> assetId = imageStorageService.extractManagedAssetId(url);
            assetId.ifPresent(uniqueAssetIds::add);
        }

        for (String assetId : uniqueAssetIds) {
            try {
                synchronized (lockForAsset(assetId)) {
                    if (isAssetPinnedOrReferenced(assetId)) {
                        log.debug("Retaining managed asset {} because it is referenced or claimed by an active transaction", assetId);
                        continue;
                    }
                    imageStorageService.deleteManagedAssetBestEffort(assetId);
                }
            } catch (Exception ex) {
                // Never propagate cleanup errors back to an already-committed content write.
                log.warn("Post-commit media cleanup encountered an error for asset {}: {}", assetId, ex.getMessage());
            }
        }
    }

    private boolean isAssetPinnedOrReferenced(String assetId) {
        AtomicInteger pins = activeTransactionPins.get(assetId);
        if (pins != null && pins.get() > 0) {
            return true;
        }
        return checkReferencedInFreshReadTx(assetId);
    }

    private boolean checkReferencedInFreshReadTx(String assetId) {
        if (readOnlyRequiresNewTx != null) {
            Boolean referenced = readOnlyRequiresNewTx.execute(status -> queryIsManagedAssetReferenced(assetId));
            return Boolean.TRUE.equals(referenced);
        }
        return queryIsManagedAssetReferenced(assetId);
    }

    private boolean queryIsManagedAssetReferenced(String trimmedAssetId) {
        return projectRepository.existsThumbnailReferencing(trimmedAssetId)
            || projectRepository.existsProjectImageReferencing(trimmedAssetId)
            || siteProfileRepository.existsMediaReferencing(trimmedAssetId)
            || teamMemberRepository.existsAvatarReferencing(trimmedAssetId)
            || testimonialRepository.existsMediaReferencing(trimmedAssetId);
    }

    private void releasePins(Set<String> managedIds) {
        for (String assetId : managedIds) {
            synchronized (lockForAsset(assetId)) {
                AtomicInteger pins = activeTransactionPins.get(assetId);
                if (pins != null && pins.decrementAndGet() <= 0) {
                    activeTransactionPins.remove(assetId, pins);
                }
            }
        }
    }

    private Object lockForAsset(String assetId) {
        int index = (assetId.hashCode() & Integer.MAX_VALUE) % LOCK_STRIPE_COUNT;
        return assetLockStripes[index];
    }
}
