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
import com.portfolio.content.InquiryResponse;
import com.portfolio.content.PricingPackageRepository;
import com.portfolio.content.PublicInquiryAckResponse;
import com.portfolio.content.ServiceRepository;
import com.portfolio.content.SiteProfileController;
import com.portfolio.content.SiteProfileRepository;
import com.portfolio.content.TeamMemberRepository;
import com.portfolio.content.TestimonialRepository;
import com.portfolio.project.AdminProjectController;
import com.portfolio.project.Project;
import com.portfolio.project.ProjectRepository;
import com.portfolio.project.ProjectRequest;
import com.portfolio.project.ProjectResponse;
import com.portfolio.project.ProjectService;
import com.portfolio.project.ProjectStatus;
import com.zaxxer.hikari.HikariDataSource;
import jakarta.persistence.EntityManagerFactory;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.http.MediaType;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.orm.jpa.LocalContainerEntityManagerFactoryBean;
import org.springframework.orm.jpa.vendor.HibernateJpaVendorAdapter;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.EnableTransactionManagement;

import javax.sql.DataSource;
import java.util.List;
import java.util.Properties;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Timeout(30)
class PhaseDOptimisticLockingTest {

    @Configuration
    @EnableTransactionManagement
    @EnableJpaRepositories(basePackageClasses = {
        ProjectRepository.class,
        InquiryRepository.class,
        AdminUserRepository.class
    })
    static class OptLockConfig {

        @Bean(destroyMethod = "close")
        HikariDataSource dataSource() {
            HikariDataSource ds = new HikariDataSource();
            ds.setJdbcUrl("jdbc:h2:mem:webora_d4_" + UUID.randomUUID().toString().replace("-", "") + ";MODE=MSSQLServer;DB_CLOSE_DELAY=-1");
            ds.setDriverClassName("org.h2.Driver");
            ds.setUsername("sa");
            ds.setPassword("");
            ds.setMaximumPoolSize(6);
            return ds;
        }

        @Bean
        LocalContainerEntityManagerFactoryBean entityManagerFactory(DataSource dataSource) {
            LocalContainerEntityManagerFactoryBean emf = new LocalContainerEntityManagerFactoryBean();
            emf.setDataSource(dataSource);
            emf.setPackagesToScan("com.portfolio");
            HibernateJpaVendorAdapter adapter = new HibernateJpaVendorAdapter();
            adapter.setGenerateDdl(true);
            emf.setJpaVendorAdapter(adapter);
            Properties props = new Properties();
            props.put("hibernate.hbm2ddl.auto", "create-drop");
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
    void verifiesCreationUpdateConcurrentRaceStaleVersion409AndCommittedDataPreservation() throws Exception {
        try (AnnotationConfigApplicationContext ctx = new AnnotationConfigApplicationContext(OptLockConfig.class)) {
            ProjectService projectService = ctx.getBean(ProjectService.class);
            ProjectRepository projectRepo = ctx.getBean(ProjectRepository.class);
            ContentManagementService contentService = ctx.getBean(ContentManagementService.class);
            InquiryRepository inquiryRepo = ctx.getBean(InquiryRepository.class);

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

            // 1. Normal creation -> version starts at 0
            ProjectResponse created = projectService.create(new ProjectRequest(
                "Lock Demo", "lock-demo", "Initial summary", "Body", "Web",
                null, null, null, null, null, false, ProjectStatus.DRAFT,
                Set.of("Java"), List.of()
            ));
            assertEquals(0L, created.version());

            // 2. Normal update with expected version 0 -> succeeds and advances version to 1
            String updateV0Json = """
                {
                  "title": "Lock Demo v1",
                  "slug": "lock-demo",
                  "shortDescription": "Updated by Admin A",
                  "fullDescription": "Body",
                  "category": "Web",
                  "featured": false,
                  "status": "PUBLISHED",
                  "technologies": ["Java"],
                  "images": [],
                  "version": 0
                }
                """;
            mockMvc.perform(put("/api/admin/projects/" + created.id())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(updateV0Json))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Lock Demo v1"))
                .andExpect(jsonPath("$.version").value(1));

            // 3. Stale version submission (version 0 instead of 1) -> 409 Conflict, safe message, data preserved
            String staleUpdateJson = """
                {
                  "title": "Stale Overwrite Attempt",
                  "slug": "lock-demo",
                  "shortDescription": "Should be rejected",
                  "fullDescription": "Body",
                  "category": "Web",
                  "featured": false,
                  "status": "DRAFT",
                  "technologies": ["Java"],
                  "images": [],
                  "version": 0
                }
                """;
            mockMvc.perform(put("/api/admin/projects/" + created.id())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(staleUpdateJson))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message", containsString("Another administrator updated this content")))
                .andExpect(jsonPath("$.message", not(containsString("Hibernate"))))
                .andExpect(jsonPath("$.message", not(containsString("projects"))));

            ProjectResponse latestAfterRejection = projectService.getById(created.id());
            assertEquals("Lock Demo v1", latestAfterRejection.title());
            assertEquals(ProjectStatus.PUBLISHED.name(), latestAfterRejection.status());
            assertEquals(1L, latestAfterRejection.version());

            // 4. Genuine database-level detached entity concurrent write race via Hibernate @Version
            Project copyOne = projectRepo.findBySlug("lock-demo").orElseThrow();
            Project copyTwo = projectRepo.findBySlug("lock-demo").orElseThrow();
            assertEquals(1L, copyOne.getVersion());
            assertEquals(1L, copyTwo.getVersion());

            copyOne.update(
                "Winner Thread", "lock-demo", "Winner", "Body", "Web",
                null, null, null, null, null, false, ProjectStatus.PUBLISHED, Set.of("Java")
            );
            Project savedOne = projectRepo.saveAndFlush(copyOne);
            assertEquals(2L, savedOne.getVersion());

            copyTwo.update(
                "Loser Thread", "lock-demo", "Loser", "Body", "Web",
                null, null, null, null, null, false, ProjectStatus.PUBLISHED, Set.of("Java")
            );
            assertThrows(OptimisticLockingFailureException.class, () -> projectRepo.saveAndFlush(copyTwo));
            assertEquals("Winner Thread", projectService.getById(created.id()).title());

            // 5. Parallel concurrent HTTP updates racing on the same SiteProfile & Inquiry versions
            String profileV0 = """
                {
                  "name": "WEBORA",
                  "headline": "Created",
                  "email": "hello@webora.dev",
                  "version": null
                }
                """;
            mockMvc.perform(put("/api/admin/profile")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(profileV0))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(0));

            ExecutorService pool = Executors.newFixedThreadPool(4);
            CountDownLatch gate = new CountDownLatch(1);
            AtomicInteger okCount = new AtomicInteger();
            AtomicInteger conflictCount = new AtomicInteger();

            List<Future<?>> futures = new java.util.ArrayList<>();
            for (int i = 0; i < 4; i++) {
                final int idx = i;
                futures.add(pool.submit(() -> {
                    gate.await();
                    String payload = """
                        {
                          "name": "WEBORA %d",
                          "headline": "Concurrent %d",
                          "email": "hello@webora.dev",
                          "version": 0
                        }
                        """.formatted(idx, idx);
                    int code = mockMvc.perform(put("/api/admin/profile")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(payload))
                        .andReturn().getResponse().getStatus();
                    if (code == 200) {
                        okCount.incrementAndGet();
                    } else if (code == 409) {
                        conflictCount.incrementAndGet();
                    }
                    return null;
                }));
            }
            gate.countDown();
            for (Future<?> f : futures) {
                f.get(5, TimeUnit.SECONDS);
            }
            pool.shutdownNow();
            assertEquals(1, okCount.get(), "Exactly one concurrent updater on version 0 may succeed");
            assertEquals(3, conflictCount.get(), "Remaining concurrent updaters must receive HTTP 409");

            // 6. Inquiry status & notes optimistic locking check
            InquiryController inquiryController = new InquiryController(inquiryRepo, null, contentService, 20, 10L, 100);
            PublicInquiryAckResponse ack = inquiryController.create(
                new InquiryRequest("Client", "client@example.com", "Scope", "Details"),
                null
            );
            InquiryResponse inqLoaded = contentService.getInquiriesPage(null, null, null, org.springframework.data.domain.PageRequest.of(0, 10))
                .getContent().stream().filter(it -> it.id().equals(ack.id())).findFirst().orElseThrow();
            assertEquals(0L, inqLoaded.version());

            mockMvc.perform(patch("/api/admin/inquiries/" + ack.id() + "/notes")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"internalNotes\":\"First note\",\"version\":0}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1));

            mockMvc.perform(patch("/api/admin/inquiries/" + ack.id() + "/status")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"status\":\"REPLIED\",\"version\":0}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));

            // 7. Backward-compatibility policy: missing/null version on API payloads does not fail legacy callers
            mockMvc.perform(patch("/api/admin/inquiries/" + ack.id() + "/notes")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"internalNotes\":\"Legacy caller omitted version\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(2));

            String omittedVersionProjectUpdate = """
                {
                  "title": "Legacy Omitted Version",
                  "slug": "lock-demo",
                  "shortDescription": "Backward compatible update",
                  "fullDescription": "Body",
                  "category": "Web",
                  "featured": false,
                  "status": "PUBLISHED",
                  "technologies": ["Java"],
                  "images": []
                }
                """;
            mockMvc.perform(put("/api/admin/projects/" + created.id())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(omittedVersionProjectUpdate))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Legacy Omitted Version"))
                .andExpect(jsonPath("$.version").value(3));
        }
    }
}
