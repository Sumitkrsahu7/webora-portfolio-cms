package com.portfolio.integration;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jdk8.Jdk8Module;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.portfolio.auth.AdminUserRepository;
import com.portfolio.config.GlobalExceptionHandler;
import com.portfolio.content.ContentManagementService;
import com.portfolio.content.InquiryController;
import com.portfolio.content.InquiryRepository;
import com.portfolio.content.InquiryRequest;
import com.portfolio.content.PricingPackageRepository;
import com.portfolio.content.PublicInquiryAckResponse;
import com.portfolio.content.ServiceRepository;
import com.portfolio.content.SiteProfileController;
import com.portfolio.content.SiteProfileRepository;
import com.portfolio.content.TeamMemberRepository;
import com.portfolio.content.TestimonialRepository;
import com.portfolio.project.AdminProjectController;
import com.portfolio.project.Project;
import com.portfolio.project.ProjectImageRequest;
import com.portfolio.project.ProjectRepository;
import com.portfolio.project.ProjectRequest;
import com.portfolio.project.ProjectResponse;
import com.portfolio.project.ProjectService;
import com.portfolio.project.ProjectStatus;
import com.zaxxer.hikari.HikariDataSource;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.metamodel.EntityType;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.http.MediaType;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.orm.jpa.LocalContainerEntityManagerFactoryBean;
import org.springframework.orm.jpa.vendor.HibernateJpaVendorAdapter;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.EnableTransactionManagement;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.List;
import java.util.Locale;
import java.util.Properties;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Real SQL Server & Flyway V1-V19 migration integration test.
 * Requires explicit disposable test database credentials via TEST_MSSQL_URL, TEST_MSSQL_USER,
 * and TEST_MSSQL_PASSWORD; never executes against MonsterASP production or when DB is offline.
 */
class SqlServerFlywayIntegrationTest {

    private static final Set<String> SYSTEM_DATABASES = Set.of("master", "model", "msdb", "tempdb");
    private static final Pattern DATABASE_NAME_PATTERN = Pattern.compile("(?i)(?:^|;)\\s*databaseName\\s*=\\s*([^;\\s]+)");

    @Test
    void safetyGuardRejectsProductionMonsterAspAndNonDisposableDatabaseUrls() {
        assertThrows(IllegalStateException.class, () ->
            assertSafeDisposableTestDatabase(
                "jdbc:sqlserver://db12345.monsterasp.net:1433;databaseName=db12345;encrypt=true;trustServerCertificate=false",
                "",
                false
            ));
        assertThrows(IllegalStateException.class, () ->
            assertSafeDisposableTestDatabase(
                "jdbc:sqlserver://localhost:1433;databaseName=master;encrypt=true;trustServerCertificate=true",
                "",
                false
            ));
        assertThrows(IllegalStateException.class, () ->
            assertSafeDisposableTestDatabase(
                "jdbc:sqlserver://prod.internal:1433;databaseName=portfolio_test",
                "jdbc:sqlserver://prod.internal:1433;databaseName=portfolio_test",
                true
            ));
        assertThrows(IllegalStateException.class, () ->
            assertSafeDisposableTestDatabase(
                "jdbc:sqlserver://remote-sql:1433;databaseName=portfolio_test",
                "",
                false
            ));
        assertDoesNotThrow(() ->
            assertSafeDisposableTestDatabase(
                "jdbc:sqlserver://localhost:1433;databaseName=portfolio_test;encrypt=true;trustServerCertificate=true",
                "",
                false
            ));
    }

    @Test
    @EnabledIfEnvironmentVariable(named = "TEST_MSSQL_URL", matches = ".+")
    void flywayMigrationsV1ThroughV17ExecuteCleanlyOnDisposableSqlServer() throws Exception {
        String url = System.getenv("TEST_MSSQL_URL");
        String user = System.getenv("TEST_MSSQL_USER");
        String pass = System.getenv("TEST_MSSQL_PASSWORD");
        boolean disposableRemoteConfirmed = "true".equalsIgnoreCase(System.getenv("TEST_MSSQL_DISPOSABLE"));

        assertSafeDisposableTestDatabase(url, System.getenv("SPRING_DATASOURCE_URL"), disposableRemoteConfirmed);

        DriverManagerDataSource dataSource = new DriverManagerDataSource();
        dataSource.setDriverClassName("com.microsoft.sqlserver.jdbc.SQLServerDriver");
        dataSource.setUrl(url);
        dataSource.setUsername(user);
        dataSource.setPassword(pass);

        Flyway flyway = Flyway.configure()
            .dataSource(dataSource)
            .locations("classpath:db/migration")
            .validateOnMigrate(true)
            .cleanDisabled(true)
            .load();

        flyway.migrate();

        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                 "SELECT COUNT(*) FROM flyway_schema_history WHERE success = 1")) {
            ResultSet rs = ps.executeQuery();
            assertTrue(rs.next());
            assertTrue(rs.getInt(1) >= 19, "Expected V1-V19 Flyway migrations to be applied");
        }

        try (Connection conn = dataSource.getConnection();
             PreparedStatement idx = conn.prepareStatement(
                 "SELECT COUNT(*) FROM sys.indexes WHERE name IN "
                     + "('IX_inquiries_created_at','IX_inquiries_type_status_created','IX_projects_created_at',"
                     + "'IX_projects_featured_created','IX_pricing_packages_published_order','IX_process_steps_published_step',"
                     + "'IX_service_policies_published_order','IX_faqs_published_order')")) {
            ResultSet rs = idx.executeQuery();
            assertTrue(rs.next());
            assertEquals(8, rs.getInt(1), "Expected all V18 performance indexes");
        }

        try (Connection conn = dataSource.getConnection();
             PreparedStatement ver = conn.prepareStatement(
                 "SELECT COUNT(*) FROM sys.columns WHERE name = 'version' AND object_id IN ("
                     + "OBJECT_ID('dbo.projects'), OBJECT_ID('dbo.site_profile'), OBJECT_ID('dbo.services'),"
                     + "OBJECT_ID('dbo.pricing_packages'), OBJECT_ID('dbo.service_policies'), OBJECT_ID('dbo.team_members'),"
                     + "OBJECT_ID('dbo.testimonials'), OBJECT_ID('dbo.experiences'), OBJECT_ID('dbo.faqs'),"
                     + "OBJECT_ID('dbo.process_steps'), OBJECT_ID('dbo.skills'), OBJECT_ID('dbo.inquiries'))")) {
            ResultSet rs = ver.executeQuery();
            assertTrue(rs.next());
            assertEquals(12, rs.getInt(1), "Expected all V19 optimistic locking version columns");
        }
    }

    @Configuration
    @EnableTransactionManagement
    @EnableJpaRepositories(basePackageClasses = {
        ProjectRepository.class,
        InquiryRepository.class,
        AdminUserRepository.class
    })
    static class SqlServerValidationConfig {

        @Bean(destroyMethod = "close")
        HikariDataSource dataSource() {
            String url = System.getenv("TEST_MSSQL_URL");
            String user = System.getenv("TEST_MSSQL_USER");
            String pass = System.getenv("TEST_MSSQL_PASSWORD");
            boolean disposableRemoteConfirmed = "true".equalsIgnoreCase(System.getenv("TEST_MSSQL_DISPOSABLE"));
            assertSafeDisposableTestDatabase(url, System.getenv("SPRING_DATASOURCE_URL"), disposableRemoteConfirmed);

            HikariDataSource ds = new HikariDataSource();
            ds.setJdbcUrl(url);
            ds.setDriverClassName("com.microsoft.sqlserver.jdbc.SQLServerDriver");
            ds.setUsername(user);
            ds.setPassword(pass);
            ds.setMaximumPoolSize(6);
            return ds;
        }

        @Bean
        LocalContainerEntityManagerFactoryBean entityManagerFactory(DataSource dataSource) {
            LocalContainerEntityManagerFactoryBean emf = new LocalContainerEntityManagerFactoryBean();
            emf.setDataSource(dataSource);
            emf.setPackagesToScan("com.portfolio");
            HibernateJpaVendorAdapter adapter = new HibernateJpaVendorAdapter();
            adapter.setGenerateDdl(false);
            emf.setJpaVendorAdapter(adapter);
            Properties props = new Properties();
            props.put("hibernate.hbm2ddl.auto", "validate");
            emf.setJpaProperties(props);
            return emf;
        }

        @Bean
        PlatformTransactionManager transactionManager(EntityManagerFactory emf) {
            return new JpaTransactionManager(emf);
        }

        @Bean
        ProjectService projectService(ProjectRepository projectRepository) {
            return new ProjectService(projectRepository);
        }

        @Bean
        ContentManagementService contentManagementService(
            SiteProfileRepository spRepo,
            TeamMemberRepository tmRepo,
            TestimonialRepository trRepo,
            ServiceRepository srRepo,
            PricingPackageRepository ppRepo,
            InquiryRepository inqRepo
        ) {
            return new ContentManagementService(spRepo, tmRepo, trRepo, srRepo, ppRepo, inqRepo, null);
        }
    }

    @Test
    @Timeout(90)
    @EnabledIfEnvironmentVariable(named = "TEST_MSSQL_URL", matches = ".+")
    void sqlServerSchemaValidationOptimisticLockingErrorMappingAndPaginationSucceed() throws Exception {
        String url = System.getenv("TEST_MSSQL_URL");
        String user = System.getenv("TEST_MSSQL_USER");
        String pass = System.getenv("TEST_MSSQL_PASSWORD");
        boolean disposableRemoteConfirmed = "true".equalsIgnoreCase(System.getenv("TEST_MSSQL_DISPOSABLE"));
        assertSafeDisposableTestDatabase(url, System.getenv("SPRING_DATASOURCE_URL"), disposableRemoteConfirmed);

        DriverManagerDataSource ds = new DriverManagerDataSource();
        ds.setDriverClassName("com.microsoft.sqlserver.jdbc.SQLServerDriver");
        ds.setUrl(url);
        ds.setUsername(user);
        ds.setPassword(pass);

        Flyway.configure()
            .dataSource(ds)
            .locations("classpath:db/migration")
            .validateOnMigrate(true)
            .cleanDisabled(true)
            .load()
            .migrate();

        try (AnnotationConfigApplicationContext ctx = new AnnotationConfigApplicationContext(SqlServerValidationConfig.class)) {
            EntityManagerFactory emf = ctx.getBean(EntityManagerFactory.class);
            Set<EntityType<?>> managedEntities = emf.getMetamodel().getEntities();
            assertEquals(14, managedEntities.size(), "All 14 JPA entities must pass Hibernate ddl-auto=validate on SQL Server");

            ProjectService projectService = ctx.getBean(ProjectService.class);
            ProjectRepository projectRepo = ctx.getBean(ProjectRepository.class);
            ContentManagementService contentService = ctx.getBean(ContentManagementService.class);
            InquiryRepository inquiryRepo = ctx.getBean(InquiryRepository.class);
            PlatformTransactionManager txManager = ctx.getBean(PlatformTransactionManager.class);

            ObjectMapper mapper = new ObjectMapper()
                .registerModule(new Jdk8Module())
                .registerModule(new JavaTimeModule());

            MockMvc mockMvc = MockMvcBuilders.standaloneSetup(
                    new AdminProjectController(projectService),
                    new SiteProfileController(contentService),
                    new InquiryController(inquiryRepo, null, contentService, 20, 10L, 100)
                )
                .setMessageConverters(new MappingJackson2HttpMessageConverter(mapper))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

            String uniqueSuffix = UUID.randomUUID().toString().substring(0, 8);
            String slug = "phase-e-sqlserver-" + uniqueSuffix;

            ProjectResponse created = projectService.create(new ProjectRequest(
                "Phase E SQL Server Project",
                slug,
                "Real SQL Server validation project",
                "Detailed SQL Server persistence verification.",
                "E-Commerce",
                "/api/public/uploads/sample-e.png",
                "https://example.com/demo",
                null,
                null,
                null,
                true,
                ProjectStatus.PUBLISHED,
                Set.of("Java 21", "SQL Server"),
                List.of(new ProjectImageRequest("/api/public/uploads/gallery-e.png", "Screen E", 0))
            ));
            assertEquals(0L, created.version());

            // Simulate two concurrent readers at v0 -> Tx A updates to v1 -> Tx B fails with Hibernate @Version conflict
            TransactionTemplate tx = new TransactionTemplate(txManager);
            tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
            Project txARead = projectRepo.findBySlug(slug).orElseThrow();
            Project txBRead = projectRepo.findBySlug(slug).orElseThrow();

            tx.executeWithoutResult(s -> {
                txARead.update(
                    "Tx A Committed v1", slug, "Updated by Tx A", "Body", "E-Commerce",
                    null, null, null, null, null, true, ProjectStatus.PUBLISHED, Set.of("SQL Server")
                );
                projectRepo.saveAndFlush(txARead);
            });

            txBRead.update(
                "Tx B Stale Overwrite", slug, "Stale write", "Body", "E-Commerce",
                null, null, null, null, null, true, ProjectStatus.PUBLISHED, Set.of("SQL Server")
            );
            assertThrows(OptimisticLockingFailureException.class, () ->
                tx.executeWithoutResult(s -> projectRepo.saveAndFlush(txBRead))
            );
            assertEquals("Tx A Committed v1", projectRepo.findById(created.id()).orElseThrow().getTitle());
            assertEquals(1L, projectRepo.findById(created.id()).orElseThrow().getVersion());

            // Stale DTO version -> HTTP 409 Conflict with sanitized payload
            ProjectRequest staleDto = new ProjectRequest(
                "Stale PUT Title", slug, "Summary", "Body", "E-Commerce",
                null, null, null, null, null, true, ProjectStatus.PUBLISHED,
                Set.of("SQL Server"), List.of(),
                null, null, null, null, null, 0L
            );
            mockMvc.perform(put("/api/admin/projects/{id}", created.id())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(mapper.writeValueAsString(staleDto)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("Reload the latest version")))
                .andExpect(jsonPath("$.message", not(containsString("SQLServer"))))
                .andExpect(jsonPath("$.message", not(containsString("dbo.projects"))));

            // Backward-compatibility null version increments cleanly from v1 -> v2
            ProjectRequest omittedVersionDto = new ProjectRequest(
                "Legacy Omitted Version", slug, "Summary", "Body", "E-Commerce",
                null, null, null, null, null, true, ProjectStatus.PUBLISHED,
                Set.of("SQL Server"), List.of(),
                null, null, null, null, null, null
            );
            ProjectResponse legacyUpdated = projectService.update(created.id(), omittedVersionDto);
            assertEquals(2L, legacyUpdated.version());

            // Duplicate slug rejection -> 409 Conflict cleanly mapped without SQL leakage
            ProjectRequest duplicateSlug = new ProjectRequest(
                "Duplicate Slug Attempt", slug, "Summary", "Body", "E-Commerce",
                null, null, null, null, null, false, ProjectStatus.DRAFT,
                Set.of("SQL Server"), List.of()
            );
            mockMvc.perform(post("/api/admin/projects")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(mapper.writeValueAsString(duplicateSlug)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("already exists")))
                .andExpect(jsonPath("$.message", not(containsString("SQLServer"))));

            // SQL Server inquiry creation + summary + pagination via MockMvc & service
            String inquiryJson = """
                {
                  "name": "Asha Test",
                  "email": "asha@example.com",
                  "subject": "Phase E SQL Server Test",
                  "message": "Verifying inquiry persistence and SQL Server pagination.",
                  "inquiryType": "QUOTE",
                  "phone": "+91 98765 43210",
                  "companyName": "Acme Retail",
                  "projectCategory": "E-Commerce",
                  "selectedPackage": "Growth Package",
                  "projectRequirements": "Multi-store catalog",
                  "websiteOrReferenceUrl": "https://example.com"
                }
                """;
            mockMvc.perform(post("/api/public/inquiries")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(inquiryJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("NEW"));

            mockMvc.perform(get("/api/admin/inquiries/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1)));

            Page<ProjectResponse> pagedProjects = projectService.getPublishedProjectsPaged("E-Commerce", PageRequest.of(0, 10));
            assertTrue(pagedProjects.getTotalElements() >= 1);

            EntityManager em = emf.createEntityManager();
            try {
                assertTrue(em.createQuery("select count(p) from Project p where p.status = :s", Long.class)
                    .setParameter("s", ProjectStatus.PUBLISHED)
                    .getSingleResult() >= 1L);
            } finally {
                em.close();
            }
        }
    }

    static void assertSafeDisposableTestDatabase(String url, String prodUrl, boolean disposableRemoteConfirmed) {
        if (url == null || url.isBlank()) {
            throw new IllegalStateException("TEST_MSSQL_URL must not be blank.");
        }
        String lower = url.toLowerCase(Locale.ROOT);
        if (!lower.startsWith("jdbc:sqlserver:")) {
            throw new IllegalStateException("TEST_MSSQL_URL must target SQL Server (jdbc:sqlserver:).");
        }
        if (lower.contains("monsterasp")) {
            throw new IllegalStateException("Refusing to run Flyway test against a MonsterASP database URL.");
        }
        if (prodUrl != null && !prodUrl.isBlank() && url.trim().equalsIgnoreCase(prodUrl.trim())) {
            throw new IllegalStateException("Refusing to run Flyway test when TEST_MSSQL_URL matches SPRING_DATASOURCE_URL.");
        }
        Matcher dbMatcher = DATABASE_NAME_PATTERN.matcher(url);
        if (dbMatcher.find()) {
            String dbName = dbMatcher.group(1).toLowerCase(Locale.ROOT);
            if (SYSTEM_DATABASES.contains(dbName)) {
                throw new IllegalStateException("Refusing to run Flyway test against SQL Server system database: " + dbName);
            }
        }
        boolean localHost = lower.contains("://localhost") || lower.contains("://127.0.0.1") || lower.contains("://[::1]");
        if (!localHost && !disposableRemoteConfirmed) {
            throw new IllegalStateException(
                "Refusing remote TEST_MSSQL_URL unless host is localhost or TEST_MSSQL_DISPOSABLE=true is set explicitly."
            );
        }
    }
}
