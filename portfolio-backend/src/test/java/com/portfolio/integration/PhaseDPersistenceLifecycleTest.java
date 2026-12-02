package com.portfolio.integration;

import com.portfolio.auth.AdminUser;
import com.portfolio.auth.AdminUserRepository;
import com.portfolio.content.Experience;
import com.portfolio.content.ExperienceRepository;
import com.portfolio.content.ExperienceRequest;
import com.portfolio.content.Faq;
import com.portfolio.content.FaqRepository;
import com.portfolio.content.FaqRequest;
import com.portfolio.content.Inquiry;
import com.portfolio.content.InquiryRepository;
import com.portfolio.content.InquiryRequest;
import com.portfolio.content.PricingPackage;
import com.portfolio.content.PricingPackageRepository;
import com.portfolio.content.PricingPackageRequest;
import com.portfolio.content.ProcessStep;
import com.portfolio.content.ProcessStepRepository;
import com.portfolio.content.ProcessStepRequest;
import com.portfolio.content.ServiceItem;
import com.portfolio.content.ServicePolicy;
import com.portfolio.content.ServicePolicyRepository;
import com.portfolio.content.ServicePolicyRequest;
import com.portfolio.content.ServiceRepository;
import com.portfolio.content.ServiceRequest;
import com.portfolio.content.SiteProfile;
import com.portfolio.content.SiteProfileRepository;
import com.portfolio.content.SiteProfileRequest;
import com.portfolio.content.Skill;
import com.portfolio.content.SkillRepository;
import com.portfolio.content.SkillRequest;
import com.portfolio.content.TeamMember;
import com.portfolio.content.TeamMemberRepository;
import com.portfolio.content.TeamMemberRequest;
import com.portfolio.content.Testimonial;
import com.portfolio.content.TestimonialRepository;
import com.portfolio.content.TestimonialRequest;
import com.portfolio.persistence.AbstractPersistableEntity;
import com.portfolio.project.Project;
import com.portfolio.project.ProjectImage;
import com.portfolio.project.ProjectRepository;
import com.portfolio.project.ProjectRequest;
import com.portfolio.project.ProjectService;
import com.portfolio.project.ProjectStatus;
import com.zaxxer.hikari.HikariDataSource;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.metamodel.EntityType;
import org.hibernate.SessionFactory;
import org.hibernate.stat.EntityStatistics;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.orm.jpa.LocalContainerEntityManagerFactoryBean;
import org.springframework.orm.jpa.vendor.HibernateJpaVendorAdapter;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.EnableTransactionManagement;
import org.springframework.transaction.support.TransactionTemplate;

import javax.sql.DataSource;
import java.time.LocalDate;
import java.util.Properties;
import java.util.Set;
import java.util.UUID;
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.*;

@Timeout(30)
class PhaseDPersistenceLifecycleTest {

    @Configuration
    @EnableTransactionManagement
    @EnableJpaRepositories(basePackageClasses = {
        ProjectRepository.class,
        InquiryRepository.class,
        AdminUserRepository.class
    })
    static class JpaTestConfig {

        @Bean(destroyMethod = "close")
        HikariDataSource dataSource() {
            HikariDataSource ds = new HikariDataSource();
            ds.setJdbcUrl("jdbc:h2:mem:webora_d3_" + UUID.randomUUID().toString().replace("-", "") + ";MODE=MSSQLServer;NON_KEYWORDS=CURRENT_ROLE;DB_CLOSE_DELAY=-1");
            ds.setDriverClassName("org.h2.Driver");
            ds.setUsername("sa");
            ds.setPassword("");
            ds.setMaximumPoolSize(4);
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
            props.put("hibernate.generate_statistics", "true");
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
    }

    private record EntityLifecycleSpec<T extends AbstractPersistableEntity>(
        Class<T> entityClass,
        Function<AnnotationConfigApplicationContext, EntityProbe<T>> probeFactory
    ) {
        @Override
        public String toString() {
            return entityClass.getSimpleName();
        }
    }

    private record EntityProbe<T extends AbstractPersistableEntity>(
        Supplier<T> creator,
        Function<T, T> persister,
        Function<T, T> loader,
        Consumer<T> mutator,
        Function<T, T> updater,
        Supplier<Long> countSupplier
    ) {}

    private static Project newTransientProject(String title, String slug) {
        try {
            var ctor = Project.class.getDeclaredConstructor();
            ctor.setAccessible(true);
            Project project = ctor.newInstance();
            project.update(
                title, slug, "Short desc", "Full", "Web",
                null, null, null, LocalDate.of(2026, 1, 1), null,
                false, ProjectStatus.PUBLISHED, Set.of("Java")
            );
            return project;
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("Could not instantiate transient Project", e);
        }
    }

    private static Stream<EntityLifecycleSpec<? extends AbstractPersistableEntity>> allFourteenEntities() {
        return Stream.of(
            repoSpec(
                AdminUser.class,
                AdminUserRepository.class,
                () -> new AdminUser("persist-" + UUID.randomUUID() + "@webora.dev", "$2a$10$hashhashhashhashhashhashhashhashhashhashhashhashha", "ADMIN"),
                e -> e.setEnabled(false)
            ),
            new EntityLifecycleSpec<>(
                Project.class,
                ctx -> {
                    ProjectRepository projectRepo = ctx.getBean(ProjectRepository.class);
                    return new EntityProbe<>(
                        () -> newTransientProject("Project " + UUID.randomUUID(), "slug-" + UUID.randomUUID()),
                        projectRepo::saveAndFlush,
                        p -> projectRepo.findBySlug(p.getSlug()).orElseThrow(),
                        e -> e.update("Updated " + e.getTitle(), e.getSlug(), "Updated short", "Full", "Web",
                            null, null, null, LocalDate.of(2026, 1, 1), null, true, ProjectStatus.PUBLISHED, Set.of("Java")),
                        projectRepo::saveAndFlush,
                        projectRepo::count
                    );
                }
            ),
            new EntityLifecycleSpec<>(
                ProjectImage.class,
                ctx -> {
                    ProjectRepository projectRepo = ctx.getBean(ProjectRepository.class);
                    TransactionTemplate tx = new TransactionTemplate(ctx.getBean(PlatformTransactionManager.class));
                    EntityManagerFactory emf = ctx.getBean(EntityManagerFactory.class);
                    Project parent = projectRepo.saveAndFlush(newTransientProject("Gallery Host", "gallery-host-" + UUID.randomUUID()));
                    ProjectImage image = new ProjectImage("/api/public/uploads/demo.png", "Initial alt", 0);
                    return new EntityProbe<>(
                        () -> image,
                        img -> tx.execute(status -> {
                            EntityManager em = org.springframework.orm.jpa.EntityManagerFactoryUtils.getTransactionalEntityManager(emf);
                            assertNotNull(em);
                            Project managedParent = em.find(Project.class, parent.getId());
                            managedParent.replaceImages(java.util.List.of(img));
                            em.flush();
                            return img;
                        }),
                        img -> tx.execute(status -> {
                            EntityManager em = org.springframework.orm.jpa.EntityManagerFactoryUtils.getTransactionalEntityManager(emf);
                            assertNotNull(em);
                            return em.find(ProjectImage.class, img.getId());
                        }),
                        img -> {},
                        img -> tx.execute(status -> {
                            EntityManager em = org.springframework.orm.jpa.EntityManagerFactoryUtils.getTransactionalEntityManager(emf);
                            assertNotNull(em);
                            ProjectImage merged = em.merge(img);
                            em.flush();
                            return merged;
                        }),
                        () -> tx.execute(status -> {
                            EntityManager em = org.springframework.orm.jpa.EntityManagerFactoryUtils.getTransactionalEntityManager(emf);
                            assertNotNull(em);
                            return em.createQuery("select count(i) from ProjectImage i", Long.class).getSingleResult();
                        })
                    );
                }
            ),
            repoSpec(
                SiteProfile.class,
                SiteProfileRepository.class,
                () -> SiteProfile.create(UUID.fromString("00000000-0000-0000-0000-000000000001"), new SiteProfileRequest(
                    "WEBORA", "Agency", null, "hi@webora.dev", null, null,
                    null, null, null, null, null,
                    null, null, null, null, null, null, null, null, null
                )),
                e -> e.update(new SiteProfileRequest(
                    "WEBORA Studio", "Updated Agency", null, "hi@webora.dev", null, null,
                    null, null, null, null, null,
                    null, null, null, null, null, null, null, null, null
                ))
            ),
            repoSpec(
                Skill.class,
                SkillRepository.class,
                () -> Skill.create(UUID.randomUUID(), new SkillRequest("Java 21", "Backend", 95, 1, true)),
                e -> e.update(new SkillRequest("Java 21 LTS", "Backend", 98, 1, true))
            ),
            repoSpec(
                ServiceItem.class,
                ServiceRepository.class,
                () -> ServiceItem.create(UUID.randomUUID(), new ServiceRequest("Custom APIs", "Backend engineering", "code", 1, true), "custom-apis"),
                e -> e.update(new ServiceRequest("Custom APIs & Cloud", "Updated backend", "code", 1, true), "custom-apis")
            ),
            repoSpec(
                Testimonial.class,
                TestimonialRepository.class,
                () -> Testimonial.create(UUID.randomUUID(), new TestimonialRequest("Rohan", "CTO", "Acme", "Great delivery", null, 1, true)),
                e -> e.update(new TestimonialRequest("Rohan", "CTO", "Acme", "Updated quote", null, 1, true))
            ),
            repoSpec(
                Inquiry.class,
                InquiryRepository.class,
                () -> Inquiry.create(UUID.randomUUID(), new InquiryRequest("Riya", "riya@client.in", "Website Quote", "Need CMS site")),
                e -> e.updateInternalNotes("Reviewed scope")
            ),
            repoSpec(
                Experience.class,
                ExperienceRepository.class,
                () -> Experience.create(UUID.randomUUID(), new ExperienceRequest(
                    "WEBORA", "https://example.com", "Lead Architect", "Remote", "FOUNDER",
                    LocalDate.of(2024, 1, 1), null, true, "Building platforms", "Java 21", 1, true
                )),
                e -> e.update(new ExperienceRequest(
                    "WEBORA", "https://example.com", "Principal Architect", "Remote", "FOUNDER",
                    LocalDate.of(2024, 1, 1), null, true, "Updated role", "Java 21, React", 1, true
                ))
            ),
            repoSpec(
                TeamMember.class,
                TeamMemberRepository.class,
                () -> TeamMember.create(UUID.randomUUID(), new TeamMemberRequest(
                    "Ananya", "Frontend Lead", "Design Systems", "Builds accessible interfaces",
                    null, null, null, 1, true
                )),
                e -> e.update(new TeamMemberRequest(
                    "Ananya", "Principal Frontend Lead", "Design Systems", "Updated bio",
                    null, null, null, 1, true
                ))
            ),
            repoSpec(
                ProcessStep.class,
                ProcessStepRepository.class,
                () -> ProcessStep.create(UUID.randomUUID(), new ProcessStepRequest(1, "Discovery", "Scope and goals", "Architecture brief", true)),
                e -> e.update(new ProcessStepRequest(1, "Discovery & Scoping", "Updated scope", "Architecture brief", true))
            ),
            repoSpec(
                PricingPackage.class,
                PricingPackageRepository.class,
                () -> PricingPackage.create(UUID.randomUUID(), new PricingPackageRequest(
                    "Growth", "growth", "WEB", "INR 45,000", "One-time", "Growing teams",
                    null, null, "6 Months Basic Support Included", false, "Request Quote", 1, true
                ), "growth"),
                e -> e.update(new PricingPackageRequest(
                    "Growth Pro", "growth", "WEB", "INR 49,000", "One-time", "Growing teams",
                    null, null, "6 Months Basic Support Included", true, "Request Quote", 1, true
                ), "growth")
            ),
            repoSpec(
                ServicePolicy.class,
                ServicePolicyRepository.class,
                () -> ServicePolicy.create(UUID.randomUUID(), new ServicePolicyRequest(
                    "Third-Party Billing", "SEPARATE_COSTS", "Domains billed at cost", "[\"Domain\"]", 1, true
                )),
                e -> e.update(new ServicePolicyRequest(
                    "Third-Party Billing", "SEPARATE_COSTS", "Updated summary", "[\"Domain\",\"Cloud\"]", 1, true
                ))
            ),
            repoSpec(
                Faq.class,
                FaqRepository.class,
                () -> Faq.create(UUID.randomUUID(), new FaqRequest("How fast is launch?", "4 weeks.", "Timeline", 1, true)),
                e -> e.update(new FaqRequest("How fast is launch?", "2-4 weeks.", "Timeline", 1, true))
            )
        );
    }

    private static <T extends AbstractPersistableEntity, R extends JpaRepository<T, UUID>> EntityLifecycleSpec<T> repoSpec(
        Class<T> entityClass,
        Class<R> repoClass,
        Supplier<T> creator,
        Consumer<T> mutator
    ) {
        return new EntityLifecycleSpec<>(
            entityClass,
            ctx -> {
                R repo = ctx.getBean(repoClass);
                return new EntityProbe<>(
                    creator,
                    repo::saveAndFlush,
                    entity -> repo.findById(readEntityId(entity)).orElseThrow(),
                    mutator,
                    repo::saveAndFlush,
                    repo::count
                );
            }
        );
    }

    private static UUID readEntityId(Object entity) {
        try {
            return (UUID) entity.getClass().getMethod("getId").invoke(entity);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("Missing getId() on " + entity.getClass().getName(), e);
        }
    }

    private static AnnotationConfigApplicationContext sharedCtx;

    @BeforeAll
    static void startContext() {
        sharedCtx = new AnnotationConfigApplicationContext(JpaTestConfig.class);
    }

    @AfterAll
    static void stopContext() {
        if (sharedCtx != null) {
            sharedCtx.close();
        }
    }

    @Test
    void jpaMetamodelContainsExactlyTheFourteenAbstractPersistableEntities() {
        EntityManagerFactory emf = sharedCtx.getBean(EntityManagerFactory.class);
        Set<Class<?>> metamodelClasses = emf.getMetamodel().getEntities().stream()
            .<Class<?>>map(EntityType::getJavaType)
            .collect(Collectors.toSet());

        Set<Class<?>> coveredClasses = allFourteenEntities()
            .map(EntityLifecycleSpec::entityClass)
            .collect(Collectors.toSet());

        assertEquals(14, metamodelClasses.size(), "Expected all 14 portfolio JPA entities in metamodel");
        assertEquals(coveredClasses, metamodelClasses, "Lifecycle suite must cover every JPA entity without omissions");
        for (Class<?> entityClass : metamodelClasses) {
            assertTrue(
                AbstractPersistableEntity.class.isAssignableFrom(entityClass),
                () -> entityClass.getName() + " must extend AbstractPersistableEntity"
            );
        }
    }

    @ParameterizedTest(name = "{0} persists with isNew=true -> false and updates without duplicate INSERT")
    @MethodSource("allFourteenEntities")
    <T extends AbstractPersistableEntity> void eachPersistableEntityFollowsSafeInsertAndDetachedUpdateLifecycle(
        EntityLifecycleSpec<T> spec
    ) {
        EntityManagerFactory emf = sharedCtx.getBean(EntityManagerFactory.class);
        Statistics stats = emf.unwrap(SessionFactory.class).getStatistics();
        stats.setStatisticsEnabled(true);

        EntityProbe<T> probe = spec.probeFactory().apply(sharedCtx);
        long countBefore = probe.countSupplier().get();
        stats.clear();

        T transientEntity = probe.creator().get();
        assertTrue(transientEntity.isNew(), spec.entityClass().getSimpleName() + " must report isNew()==true before persist");

        T persisted = probe.persister().apply(transientEntity);
        assertFalse(persisted.isNew(), spec.entityClass().getSimpleName() + " must report isNew()==false after @PostPersist");
        EntityStatistics insertStats = stats.getEntityStatistics(spec.entityClass().getName());
        assertEquals(0L, insertStats.getLoadCount(), spec.entityClass().getSimpleName() + " must not run pre-insert SELECT");
        assertEquals(1L, insertStats.getInsertCount(), spec.entityClass().getSimpleName() + " must insert once");

        stats.clear();
        T reloaded = probe.loader().apply(persisted);
        assertNotNull(reloaded);
        assertFalse(reloaded.isNew(), spec.entityClass().getSimpleName() + " must report isNew()==false after @PostLoad");

        probe.mutator().accept(reloaded);
        stats.clear();
        T updated = probe.updater().apply(reloaded);
        assertFalse(updated.isNew(), spec.entityClass().getSimpleName() + " must remain isNew()==false after update");
        EntityStatistics updateStats = stats.getEntityStatistics(spec.entityClass().getName());
        assertEquals(0L, updateStats.getInsertCount(), spec.entityClass().getSimpleName() + " update must not issue duplicate INSERT");
        assertEquals(countBefore + 1L, probe.countSupplier().get(), spec.entityClass().getSimpleName() + " row count must grow by 1");
    }
}
