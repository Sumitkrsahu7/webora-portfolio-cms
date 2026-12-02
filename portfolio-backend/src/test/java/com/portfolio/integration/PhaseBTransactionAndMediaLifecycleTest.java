package com.portfolio.integration;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import com.cloudinary.Cloudinary;
import com.cloudinary.Uploader;
import com.portfolio.auth.AdminUser;
import com.portfolio.auth.AdminUserDetailsService;
import com.portfolio.auth.AdminUserRepository;
import com.portfolio.auth.JwtAuthenticationFilter;
import com.portfolio.auth.JwtService;
import com.portfolio.config.GlobalExceptionHandler;
import com.portfolio.config.SecurityConfig;
import com.portfolio.content.*;
import com.portfolio.project.*;
import com.portfolio.storage.ImageController;
import com.portfolio.storage.ImageStorageService;
import com.portfolio.storage.MediaAssetLifecycleService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.mock.web.MockServletContext;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.annotation.EnableTransactionManagement;
import org.springframework.transaction.support.AbstractPlatformTransactionManager;
import org.springframework.transaction.support.DefaultTransactionStatus;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

import java.io.IOException;
import java.lang.reflect.Proxy;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Spring ApplicationContext integration tests exercising real @Transactional proxies,
 * @TransactionalEventListener(AFTER_COMMIT), SecurityFilterChain RBAC/JWT verification,
 * draft/published isolation, and media lifecycle guarantees without live SQL Server.
 */
class PhaseBTransactionAndMediaLifecycleTest {

    private static final String TEST_SECRET = Base64.getEncoder()
        .encodeToString("0123456789abcdef0123456789abcdef".getBytes(StandardCharsets.UTF_8));

    private static final byte[] MINIMAL_PNG = new byte[]{
        (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D
    };

    @Test
    void transactionalRollbackPreservesOldMediaAndCommitCleansOnlyUnreferencedOwnedAssets(@TempDir Path uploadDir) throws Exception {
        RecordingTxManager txManager = new RecordingTxManager();
        InMemoryStores stores = new InMemoryStores();
        ImageStorageService storageService = new ImageStorageService(uploadDir.toString(), "local", "", "", "");

        // Store 4 managed local assets and 1 external asset URL
        ImageStorageService.StoredImage oldThumb = storageService.store(new MockMultipartFile("file", "a.png", "image/png", MINIMAL_PNG));
        ImageStorageService.StoredImage sharedImg = storageService.store(new MockMultipartFile("file", "b.png", "image/png", MINIMAL_PNG));
        ImageStorageService.StoredImage newThumb = storageService.store(new MockMultipartFile("file", "c.png", "image/png", MINIMAL_PNG));
        ImageStorageService.StoredImage profileResume = storageService.store(new MockMultipartFile("file", "r.png", "image/png", MINIMAL_PNG));

        // Seed Project A and TeamMember sharing sharedImg via BeanUtils (avoids protected ctor)
        Project projA = org.springframework.beans.BeanUtils.instantiateClass(Project.class);
        ReflectionTestUtils.setField(projA, "id", UUID.randomUUID());
        projA.update("Project A", "project-a", "Short A", "Full A", "Web",
            oldThumb.url(), null, null, null, null, false, ProjectStatus.PUBLISHED, Set.of("Java"));
        projA.replaceImages(List.of(new ProjectImage(sharedImg.url(), "Shared", 0)));
        stores.projects.put(projA.getId(), projA);

        TeamMember member = TeamMember.create(UUID.randomUUID(),
            new TeamMemberRequest("Maya", "Engineer", null, null, sharedImg.url(), null, null, 1, true));
        stores.teamMembers.put(member.getId(), member);

        SiteProfile profile = SiteProfile.create(UUID.fromString("00000000-0000-0000-0000-000000000001"),
            new SiteProfileRequest("WEBORA", "Agency", null, null, null, null, null, profileResume.url(), null, null, null, null, null, null, null, null, null, null, null, null));
        stores.profiles.put(profile.getId(), profile);

        TestContextConfig.reset(txManager, stores, storageService);

        try (AnnotationConfigWebApplicationContext context = new AnnotationConfigWebApplicationContext()) {
            context.setEnvironment(new MockEnvironment()
                .withProperty("springdoc.swagger-ui.enabled", "false")
                .withProperty("app.cors.frontend-origin", "http://localhost:5173")
                .withProperty("app.cors.admin-origin", "http://localhost:4200"));
            context.setServletContext(new MockServletContext());
            context.register(TestContextConfig.class);
            context.refresh();

            ProjectService projectService = context.getBean(ProjectService.class);
            MockMvc mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();

            AdminUser superAdmin = new AdminUser("super@webora.dev", "$2a$10$hash", "SUPER_ADMIN");
            stores.admins.put(superAdmin.getId(), superAdmin);
            AdminUser regularAdmin = new AdminUser("editor@webora.dev", "$2a$10$hash", "ADMIN");
            stores.admins.put(regularAdmin.getId(), regularAdmin);

            JwtService jwtService = context.getBean(JwtService.class);
            AdminUserDetailsService uds = context.getBean(AdminUserDetailsService.class);
            String adminToken = jwtService.generateToken(uds.loadUserByUsername("editor@webora.dev"));

            // 1. Simulate DB save failure -> Transaction rolls back & AFTER_COMMIT cleanup does NOT delete oldThumb!
            stores.failNextSave.set(true);
            assertThrows(RuntimeException.class, () ->
                projectService.update(projA.getId(), new ProjectRequest(
                    "Project A", "project-a", "Short A", null, null,
                    newThumb.url(), null, null, null, null, false, ProjectStatus.PUBLISHED,
                    Set.of("Java"), List.of()
                ))
            );
            assertEquals(1, txManager.rollbacks.get());
            assertTrue(Files.isRegularFile(storageService.getImagePath(oldThumb.filename())),
                "Rolled-back update must NOT delete old thumbnail");

            // Restore in-memory entity to pre-rollback committed state (emulating DB rollback isolation)
            projA.update("Project A", "project-a", "Short A", "Full A", "Web",
                oldThumb.url(), null, null, null, null, false, ProjectStatus.PUBLISHED, Set.of("Java"));
            projA.replaceImages(List.of(new ProjectImage(sharedImg.url(), "Shared", 0)));

            // 2. Manual delete of still-referenced profileResume is rejected with 409 Conflict
            mockMvc.perform(delete("/api/admin/uploads/" + profileResume.filename())
                    .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isConflict());
            assertTrue(Files.isRegularFile(storageService.getImagePath(profileResume.filename())));

            // 3. Successful update removes oldThumb AND leaves sharedImg (referenced by TeamMember) intact!
            projectService.update(projA.getId(), new ProjectRequest(
                "Project A Updated", "project-a", "Short A", null, null,
                newThumb.url(), null, null, null, null, false, ProjectStatus.PUBLISHED,
                Set.of("Java"), List.of()
            ));
            assertFalse(Files.exists(uploadDir.resolve(oldThumb.filename())),
                "Committed replacement must clean up unreferenced oldThumb");
            assertTrue(Files.isRegularFile(storageService.getImagePath(sharedImg.filename())),
                "Shared asset still referenced by TeamMember must NOT be deleted");
            assertTrue(Files.isRegularFile(storageService.getImagePath(newThumb.filename())));

            // 4. Draft vs Published isolation & expired/invalid JWT rejection through SecurityFilterChain
            Project draft = org.springframework.beans.BeanUtils.instantiateClass(Project.class);
            ReflectionTestUtils.setField(draft, "id", UUID.randomUUID());
            draft.update("Secret Draft", "secret-draft", "Hidden", null, null,
                "https://external.example.org/banner.jpg", null, null, null, null, false, ProjectStatus.DRAFT, Set.of());
            stores.projects.put(draft.getId(), draft);

            mockMvc.perform(get("/api/public/projects/secret-draft"))
                .andExpect(status().isNotFound());
            mockMvc.perform(get("/api/public/projects/project-a"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Project A Updated"));

            JwtService expiredJwtService = new JwtService(TEST_SECRET, -5000L);
            String expiredToken = expiredJwtService.generateToken(uds.loadUserByUsername("editor@webora.dev"));
            mockMvc.perform(get("/api/admin/services").header("Authorization", "Bearer " + expiredToken))
                .andExpect(status().isUnauthorized());
            mockMvc.perform(get("/api/admin/services").header("Authorization", "Bearer tampered.jwt.sig"))
                .andExpect(status().isUnauthorized());

            // 5. Project deletion cleans up newThumb after commit & never crashes on external URLs
            projectService.delete(projA.getId());
            assertFalse(Files.exists(uploadDir.resolve(newThumb.filename())));
            projectService.delete(draft.getId());
        }
    }

    @Test
    void cloudinaryPostCommitFailureLogsWarningWithoutBreakingCommittedDelete(@TempDir Path uploadDir) throws Exception {
        RecordingTxManager txManager = new RecordingTxManager();
        InMemoryStores stores = new InMemoryStores();

        com.cloudinary.Configuration cloudCfg = new com.cloudinary.Configuration(Map.of(
            "cloud_name", "webora-cloud", "api_key", "k", "api_secret", "s"
        ));
        Uploader failingUploader = new Uploader(new Cloudinary(cloudCfg), new com.cloudinary.http5.UploaderStrategy()) {
            @Override
            public Map destroy(String publicId, Map options) throws IOException {
                throw new IOException("Cloudinary down");
            }
        };
        Cloudinary stubCloudinary = new Cloudinary(cloudCfg) {
            @Override
            public Uploader uploader() {
                return failingUploader;
            }
        };

        ImageStorageService cloudService = new ImageStorageService(
            uploadDir.toString(), "cloudinary", "webora-cloud", "k", "s", 10, stubCloudinary
        );

        UUID id = UUID.randomUUID();
        String managedCloudUrl = "https://res.cloudinary.com/webora-cloud/image/upload/v1/webora_" + id + ".png";
        TeamMember member = TeamMember.create(UUID.randomUUID(),
            new TeamMemberRequest("Sam", "Lead", null, null, managedCloudUrl, null, null, 1, true));
        stores.teamMembers.put(member.getId(), member);

        TestContextConfig.reset(txManager, stores, cloudService);

        Logger storageLogger = (Logger) LoggerFactory.getLogger(ImageStorageService.class);
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.start();
        storageLogger.addAppender(appender);

        try (AnnotationConfigWebApplicationContext context = new AnnotationConfigWebApplicationContext()) {
            context.setEnvironment(new MockEnvironment()
                .withProperty("springdoc.swagger-ui.enabled", "false")
                .withProperty("app.cors.frontend-origin", "http://localhost:5173")
                .withProperty("app.cors.admin-origin", "http://localhost:4200"));
            context.setServletContext(new MockServletContext());
            context.register(TestContextConfig.class);
            context.refresh();

            ContentManagementService contentService = context.getBean(ContentManagementService.class);
            assertDoesNotThrow(() -> contentService.deleteTeamMember(member.getId()));
            assertFalse(stores.teamMembers.containsKey(member.getId()));
            assertTrue(appender.list.stream().anyMatch(e ->
                e.getFormattedMessage().contains("Post-commit Cloudinary asset cleanup failed")));
        } finally {
            storageLogger.detachAppender(appender);
        }
    }

    @Test
    void concurrentReferenceCreationAndCleanupNeverDeletesLiveCommittedAsset(@TempDir Path uploadDir) throws Exception {
        RecordingTxManager txManager = new RecordingTxManager();
        InMemoryStores stores = new InMemoryStores();
        ImageStorageService storageService = new ImageStorageService(uploadDir.toString(), "local", "", "", "");

        ImageStorageService.StoredImage sharedAsset = storageService.store(
            new MockMultipartFile("file", "concurrent.png", "image/png", MINIMAL_PNG)
        );

        Project projA = org.springframework.beans.BeanUtils.instantiateClass(Project.class);
        ReflectionTestUtils.setField(projA, "id", UUID.randomUUID());
        projA.update("Project Concurrent", "project-concurrent", "Short", "Full", "Web",
            sharedAsset.url(), null, null, null, null, false, ProjectStatus.PUBLISHED, Set.of("Java"));
        stores.projects.put(projA.getId(), projA);

        TestContextConfig.reset(txManager, stores, storageService);

        try (AnnotationConfigWebApplicationContext context = new AnnotationConfigWebApplicationContext()) {
            context.setEnvironment(new MockEnvironment()
                .withProperty("springdoc.swagger-ui.enabled", "false")
                .withProperty("app.cors.frontend-origin", "http://localhost:5173")
                .withProperty("app.cors.admin-origin", "http://localhost:4200"));
            context.setServletContext(new MockServletContext());
            context.register(TestContextConfig.class);
            context.refresh();

            ProjectService projectService = context.getBean(ProjectService.class);
            ContentManagementService contentService = context.getBean(ContentManagementService.class);
            MediaAssetLifecycleService lifecycleService = context.getBean(MediaAssetLifecycleService.class);

            // Transaction B pins the asset and writes an uncommitted TeamMember row (not yet visible under READ COMMITTED).
            CountDownLatch txBPinnedAndUncommitted = new CountDownLatch(1);
            CountDownLatch allowTxBCommit = new CountDownLatch(1);

            TransactionTemplate txTemplate = new TransactionTemplate(txManager);
            ExecutorService pool = Executors.newSingleThreadExecutor();
            Future<TeamMemberResponse> txBFuture = pool.submit(() -> txTemplate.execute(status -> {
                stores.hideTeamMemberSavesFromReadQueries.set(true);
                try {
                    TeamMemberResponse created = contentService.createTeamMember(
                        new TeamMemberRequest("Nina", "Architect", null, null, sharedAsset.url(), null, null, 1, true)
                    );
                    txBPinnedAndUncommitted.countDown();
                    assertTrue(allowTxBCommit.await(5, TimeUnit.SECONDS));
                    return created;
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    throw new IllegalStateException(e);
                } finally {
                    stores.hideTeamMemberSavesFromReadQueries.set(false);
                }
            }));

            assertTrue(txBPinnedAndUncommitted.await(5, TimeUnit.SECONDS));

            // Transaction A removes Project A referencing sharedAsset and commits while Transaction B is still uncommitted.
            projectService.delete(projA.getId());

            // Manual delete while Transaction B is still in-flight must also fail with 409 Conflict.
            org.springframework.web.server.ResponseStatusException manualDeleteEx = assertThrows(
                org.springframework.web.server.ResponseStatusException.class,
                () -> lifecycleService.deleteManagedAssetIfUnreferenced(sharedAsset.filename())
            );
            assertEquals(409, manualDeleteEx.getStatusCode().value());

            // Let Transaction B finish committing and releasing its pin.
            allowTxBCommit.countDown();
            TeamMemberResponse savedMember = txBFuture.get(5, TimeUnit.SECONDS);
            pool.shutdownNow();

            assertNotNull(savedMember);
            assertTrue(Files.isRegularFile(uploadDir.resolve(sharedAsset.filename())),
                "Asset referenced by concurrent Transaction B must remain on disk after both transactions commit");

            // Confirm Transaction B's pin was cleanly released upon commit so a subsequent delete removes the orphan.
            contentService.deleteTeamMember(savedMember.id());
            assertFalse(Files.exists(uploadDir.resolve(sharedAsset.filename())));
        }
    }

    static class InMemoryStores {
        final Map<UUID, Project> projects = new ConcurrentHashMap<>();
        final Map<UUID, SiteProfile> profiles = new ConcurrentHashMap<>();
        final Map<UUID, TeamMember> teamMembers = new ConcurrentHashMap<>();
        final Map<UUID, Testimonial> testimonials = new ConcurrentHashMap<>();
        final Map<UUID, ServiceItem> services = new ConcurrentHashMap<>();
        final Map<UUID, PricingPackage> packages = new ConcurrentHashMap<>();
        final Map<UUID, Inquiry> inquiries = new ConcurrentHashMap<>();
        final Map<UUID, AdminUser> admins = new ConcurrentHashMap<>();
        final AtomicBoolean failNextSave = new AtomicBoolean(false);
        final AtomicBoolean hideTeamMemberSavesFromReadQueries = new AtomicBoolean(false);
    }

    static class RecordingTxManager extends AbstractPlatformTransactionManager {
        final AtomicInteger commits = new AtomicInteger();
        final AtomicInteger rollbacks = new AtomicInteger();
        private final ThreadLocal<Object> activeTx = new ThreadLocal<>();

        @Override protected Object doGetTransaction() {
            Object existing = activeTx.get();
            return existing != null ? existing : new Object();
        }
        @Override protected boolean isExistingTransaction(Object transaction) {
            return activeTx.get() == transaction;
        }
        @Override protected void doBegin(Object transaction, TransactionDefinition definition) {
            activeTx.set(transaction);
        }
        @Override protected Object doSuspend(Object transaction) {
            Object prev = activeTx.get();
            activeTx.remove();
            return prev;
        }
        @Override protected void doResume(Object transaction, Object suspendedResources) {
            if (suspendedResources != null) {
                activeTx.set(suspendedResources);
            }
        }
        @Override protected void doCommit(DefaultTransactionStatus status) { commits.incrementAndGet(); }
        @Override protected void doRollback(DefaultTransactionStatus status) { rollbacks.incrementAndGet(); }
        @Override protected void doCleanupAfterCompletion(Object transaction) {
            if (activeTx.get() == transaction) {
                activeTx.remove();
            }
        }
    }

    @Configuration
    @EnableWebMvc
    @EnableWebSecurity
    @EnableTransactionManagement
    @Import({SecurityConfig.class, AuthenticationConfiguration.class, GlobalExceptionHandler.class})
    static class TestContextConfig {
        static RecordingTxManager txManagerBean;
        static InMemoryStores stores;
        static ImageStorageService storageServiceBean;

        static void reset(RecordingTxManager tx, InMemoryStores st, ImageStorageService img) {
            txManagerBean = tx;
            stores = st;
            storageServiceBean = img;
        }

        @Bean PlatformTransactionManager transactionManager() { return txManagerBean; }
        @Bean JwtService jwtService() { return new JwtService(TEST_SECRET, 900_000L); }
        @Bean ImageStorageService imageStorageService() { return storageServiceBean; }

        private static <T> T repoProxy(Class<T> iface, java.lang.reflect.InvocationHandler delegate) {
            Object marker = new Object();
            return iface.cast(Proxy.newProxyInstance(
                iface.getClassLoader(),
                new Class<?>[]{iface},
                (proxy, method, args) -> {
                    if (method.getDeclaringClass() == Object.class) {
                        return switch (method.getName()) {
                            case "hashCode" -> System.identityHashCode(proxy);
                            case "equals" -> proxy == (args != null && args.length > 0 ? args[0] : null);
                            case "toString" -> iface.getSimpleName() + "$Proxy@" + Integer.toHexString(System.identityHashCode(marker));
                            default -> method.invoke(marker, args);
                        };
                    }
                    return delegate.invoke(proxy, method, args);
                }
            ));
        }

        @Bean AdminUserRepository adminUserRepository() {
            return repoProxy(AdminUserRepository.class, (p, m, a) -> switch (m.getName()) {
                case "findByEmail" -> stores.admins.values().stream()
                    .filter(u -> u.getEmail().equalsIgnoreCase((String) a[0])).findFirst();
                default -> throw new UnsupportedOperationException(m.getName());
            });
        }

        @Bean AdminUserDetailsService adminUserDetailsService(AdminUserRepository r) {
            return new AdminUserDetailsService(r);
        }

        @Bean JwtAuthenticationFilter jwtAuthenticationFilter(JwtService j, AdminUserDetailsService d) {
            return new JwtAuthenticationFilter(j, d);
        }

        @Bean ProjectRepository projectRepository() {
            return repoProxy(ProjectRepository.class, (p, m, a) -> switch (m.getName()) {
                case "findById" -> Optional.ofNullable(stores.projects.get(a[0]));
                case "findBySlugAndStatus" -> stores.projects.values().stream()
                    .filter(pr -> pr.getSlug().equals(a[0]) && pr.getStatus() == a[1]).findFirst();
                case "existsBySlug" -> stores.projects.values().stream().anyMatch(pr -> pr.getSlug().equals(a[0]));
                case "existsBySlugAndIdNot" -> stores.projects.values().stream()
                    .anyMatch(pr -> pr.getSlug().equals(a[0]) && !pr.getId().equals(a[1]));
                case "save", "saveAndFlush" -> {
                    if (stores.failNextSave.getAndSet(false)) {
                        throw new RuntimeException("Simulated DB write failure");
                    }
                    Project pr = (Project) a[0];
                    if (pr.getId() == null) {
                        ReflectionTestUtils.setField(pr, "id", UUID.randomUUID());
                    }
                    stores.projects.put(pr.getId(), pr);
                    yield pr;
                }
                case "delete" -> { stores.projects.remove(((Project) a[0]).getId()); yield null; }
                case "existsThumbnailReferencing" -> stores.projects.values().stream()
                    .anyMatch(pr -> pr.getThumbnailUrl() != null && pr.getThumbnailUrl().contains((String) a[0]));
                case "existsProjectImageReferencing" -> stores.projects.values().stream()
                    .flatMap(pr -> pr.getImages().stream())
                    .anyMatch(img -> img.getImageUrl() != null && img.getImageUrl().contains((String) a[0]));
                default -> throw new UnsupportedOperationException(m.getName());
            });
        }

        @Bean SiteProfileRepository siteProfileRepository() {
            return repoProxy(SiteProfileRepository.class, (p, m, a) -> switch (m.getName()) {
                case "findById" -> Optional.ofNullable(stores.profiles.get(a[0]));
                case "save", "saveAndFlush" -> {
                    SiteProfile sp = (SiteProfile) a[0];
                    stores.profiles.put(sp.getId(), sp);
                    yield sp;
                }
                case "existsMediaReferencing" -> stores.profiles.values().stream()
                    .anyMatch(sp -> containsAny((String) a[0], sp.getAvatarUrl(), sp.getResumeUrl(), sp.getLogoUrl()));
                default -> throw new UnsupportedOperationException(m.getName());
            });
        }

        @Bean TeamMemberRepository teamMemberRepository() {
            return repoProxy(TeamMemberRepository.class, (p, m, a) -> switch (m.getName()) {
                case "findById" -> Optional.ofNullable(stores.teamMembers.get(a[0]));
                case "save", "saveAndFlush" -> {
                    TeamMember tm = (TeamMember) a[0];
                    stores.teamMembers.put(tm.getId(), tm);
                    yield tm;
                }
                case "delete" -> { stores.teamMembers.remove(((TeamMember) a[0]).getId()); yield null; }
                case "existsAvatarReferencing" -> !stores.hideTeamMemberSavesFromReadQueries.get()
                    && stores.teamMembers.values().stream()
                        .anyMatch(tm -> containsAny((String) a[0], tm.getAvatarUrl()));
                default -> throw new UnsupportedOperationException(m.getName());
            });
        }

        @Bean TestimonialRepository testimonialRepository() {
            return repoProxy(TestimonialRepository.class, (p, m, a) -> switch (m.getName()) {
                case "findById" -> Optional.ofNullable(stores.testimonials.get(a[0]));
                case "existsMediaReferencing" -> stores.testimonials.values().stream()
                    .anyMatch(t -> containsAny((String) a[0], t.getAvatarUrl(), t.getThumbnailUrl()));
                default -> throw new UnsupportedOperationException(m.getName());
            });
        }

        @Bean ServiceRepository serviceRepository() {
            return repoProxy(ServiceRepository.class, (p, m, a) -> switch (m.getName()) {
                case "findAllByOrderByDisplayOrderAscTitleAsc" -> new ArrayList<>(stores.services.values());
                case "existsBySlugIgnoreCaseAndIdNot" -> false;
                case "save", "saveAndFlush" -> {
                    ServiceItem s = (ServiceItem) a[0];
                    stores.services.put(s.getId(), s);
                    yield s;
                }
                default -> throw new UnsupportedOperationException(m.getName());
            });
        }

        @Bean PricingPackageRepository pricingPackageRepository() {
            return repoProxy(PricingPackageRepository.class, (p, m, a) -> Optional.empty());
        }

        @Bean InquiryRepository inquiryRepository() {
            return repoProxy(InquiryRepository.class, (p, m, a) -> Optional.empty());
        }

        @Bean MediaAssetLifecycleService mediaAssetLifecycleService(
            ImageStorageService img,
            ProjectRepository pr,
            SiteProfileRepository sp,
            TeamMemberRepository tm,
            TestimonialRepository tr,
            PlatformTransactionManager txManager
        ) {
            return new MediaAssetLifecycleService(img, pr, sp, tm, tr, txManager);
        }

        @Bean ProjectService projectService(
            ProjectRepository pr,
            org.springframework.context.ApplicationEventPublisher pub,
            MediaAssetLifecycleService lifecycle
        ) {
            return new ProjectService(pr, pub, lifecycle);
        }

        @Bean ContentManagementService contentManagementService(
            SiteProfileRepository sp, TeamMemberRepository tm, TestimonialRepository tr,
            ServiceRepository sr, PricingPackageRepository ppr, InquiryRepository ir,
            org.springframework.context.ApplicationEventPublisher pub,
            MediaAssetLifecycleService lifecycle
        ) {
            return new ContentManagementService(sp, tm, tr, sr, ppr, ir, pub, lifecycle);
        }

        @Bean ImageController imageController(ImageStorageService img, MediaAssetLifecycleService lifecycle) {
            return new ImageController(img, lifecycle);
        }

        @Bean PublicProjectController publicProjectController(ProjectService ps) {
            return new PublicProjectController(ps);
        }

        @Bean ServiceController serviceController(ServiceRepository sr, ContentManagementService cms) {
            return new ServiceController(sr, cms);
        }

        private static boolean containsAny(String needle, String... candidates) {
            for (String c : candidates) {
                if (c != null && c.contains(needle)) {
                    return true;
                }
            }
            return false;
        }
    }
}
