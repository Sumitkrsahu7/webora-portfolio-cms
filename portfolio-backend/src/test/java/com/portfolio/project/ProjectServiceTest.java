package com.portfolio.project;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jdk8.Jdk8Module;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageRequest;

import java.lang.reflect.Proxy;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import static org.junit.jupiter.api.Assertions.*;

class ProjectServiceTest {

    @Test
    void getFeaturedProjectsUsesSqlPageableOfSixAndSingleBatchTechQuery() {
        UUID id = UUID.randomUUID();
        ProjectSummaryProjection row = projection(id, "Webora Commerce", "webora-commerce", true);
        List<String> calls = new ArrayList<>();

        ProjectRepository repository = (ProjectRepository) Proxy.newProxyInstance(
            ProjectRepository.class.getClassLoader(),
            new Class<?>[]{ProjectRepository.class},
            (proxy, method, args) -> {
                calls.add(method.getName());
                if ("findFeaturedSummaryByStatus".equals(method.getName())) {
                    assertEquals(ProjectStatus.PUBLISHED, args[0]);
                    assertEquals(PageRequest.of(0, 6), args[1]);
                    return List.of(row);
                }
                if ("findTechnologiesByProjectIds".equals(method.getName())) {
                    assertEquals(List.of(id), args[0]);
                    return List.of(
                        new Object[]{id, "Java 21"},
                        new Object[]{id, "Spring Boot"}
                    );
                }
                throw new UnsupportedOperationException("Unexpected call: " + method.getName());
            }
        );

        ProjectService service = new ProjectService(repository);
        List<ProjectResponse> result = service.getFeaturedProjects();

        assertEquals(1, result.size());
        assertEquals("Webora Commerce", result.get(0).title());
        assertEquals("Acme Retail", result.get(0).clientName());
        assertEquals("Full-stack delivery", result.get(0).roleSummary());
        assertEquals("Legacy checkout bottleneck", result.get(0).problemStatement());
        assertNull(result.get(0).fullDescription());
        assertNull(result.get(0).solutionSummary());
        assertNull(result.get(0).outcomeMetrics());
        assertTrue(result.get(0).images().isEmpty());
        assertEquals(Set.of("Java 21", "Spring Boot"), result.get(0).technologies());
        assertEquals(List.of("findFeaturedSummaryByStatus", "findTechnologiesByProjectIds"), calls);
    }

    @Test
    void getPublishedProjectsSkipsTechQueryWhenEmpty() {
        List<String> calls = new ArrayList<>();
        ProjectRepository repository = (ProjectRepository) Proxy.newProxyInstance(
            ProjectRepository.class.getClassLoader(),
            new Class<?>[]{ProjectRepository.class},
            (proxy, method, args) -> {
                calls.add(method.getName());
                if ("findSummaryByStatus".equals(method.getName())) {
                    assertEquals(ProjectStatus.PUBLISHED, args[0]);
                    return List.of();
                }
                throw new UnsupportedOperationException("Unexpected call: " + method.getName());
            }
        );

        ProjectService service = new ProjectService(repository);
        List<ProjectResponse> result = service.getPublishedProjects();

        assertTrue(result.isEmpty());
        assertEquals(List.of("findSummaryByStatus"), calls);
    }

    @Test
    void caseStudyFieldsCreatePreservePartialUpdateAndExplicitClear() throws Exception {
        Map<UUID, Project> store = new ConcurrentHashMap<>();
        ProjectRepository repository = (ProjectRepository) Proxy.newProxyInstance(
            ProjectRepository.class.getClassLoader(),
            new Class<?>[]{ProjectRepository.class},
            (proxy, method, args) -> {
                switch (method.getName()) {
                    case "existsBySlug":
                        return store.values().stream().anyMatch(p -> p.getSlug().equals(args[0]));
                    case "existsBySlugAndIdNot":
                        return store.values().stream().anyMatch(p -> p.getSlug().equals(args[0]) && !p.getId().equals(args[1]));
                    case "save", "saveAndFlush":
                        Project p = (Project) args[0];
                        if (p.getId() == null) {
                            p.onCreate();
                        } else {
                            p.onUpdate();
                        }
                        store.put(p.getId(), p);
                        return p;
                    case "findById":
                        return Optional.ofNullable(store.get(args[0]));
                    case "findBySlugAndStatus":
                        return store.values().stream()
                            .filter(item -> item.getSlug().equals(args[0]) && item.getStatus() == args[1])
                            .findFirst();
                    default:
                        throw new UnsupportedOperationException("Unexpected call: " + method.getName());
                }
            }
        );

        ProjectService service = new ProjectService(repository);

        // 1. Create without V17 values (older 14-arg constructor)
        ProjectResponse plain = service.create(new ProjectRequest(
            "Plain Project", "plain-project", "Short", "Full", "Web",
            null, null, null, null, null, false, ProjectStatus.PUBLISHED, Set.of("React"), List.of()
        ));
        assertNull(plain.clientName());
        assertNull(plain.problemStatement());

        // 2. Create with all 5 V17 values
        ProjectResponse created = service.create(new ProjectRequest(
            "Case Study App", "case-study-app", "Short", "Full", "Web App",
            null, "https://example.com", null, null, null, true, ProjectStatus.PUBLISHED,
            Set.of("React", "Spring Boot"), List.of(),
            Optional.of("Acme Retail"),
            Optional.of("Full-Stack Engineering"),
            Optional.of("Manual order tracking"),
            Optional.of("Automated portal"),
            Optional.of("Faster order processing")
        ));
        assertEquals("Acme Retail", created.clientName());
        assertEquals("Full-Stack Engineering", created.roleSummary());
        assertEquals("Manual order tracking", created.problemStatement());
        assertEquals("Automated portal", created.solutionSummary());
        assertEquals("Faster order processing", created.outcomeMetrics());

        // 3. Update unrelated field while omitting V17 properties (all null Optionals) -> preserves all 5!
        ProjectResponse afterOmittedUpdate = service.update(created.id(), new ProjectRequest(
            "Case Study App v2", "case-study-app", "Updated short", "Full", "Web App",
            null, "https://example.com", null, null, null, true, ProjectStatus.PUBLISHED,
            Set.of("React", "Spring Boot"), List.of()
        ));
        assertEquals("Case Study App v2", afterOmittedUpdate.title());
        assertEquals("Acme Retail", afterOmittedUpdate.clientName());
        assertEquals("Full-Stack Engineering", afterOmittedUpdate.roleSummary());
        assertEquals("Manual order tracking", afterOmittedUpdate.problemStatement());
        assertEquals("Automated portal", afterOmittedUpdate.solutionSummary());
        assertEquals("Faster order processing", afterOmittedUpdate.outcomeMetrics());

        // 4. Update one V17 property without changing the other four
        ProjectResponse afterSingleUpdate = service.update(created.id(), new ProjectRequest(
            "Case Study App v2", "case-study-app", "Updated short", "Full", "Web App",
            null, "https://example.com", null, null, null, true, ProjectStatus.PUBLISHED,
            Set.of("React"), List.of(),
            null, null, Optional.of("Updated problem"), null, null
        ));
        assertEquals("Acme Retail", afterSingleUpdate.clientName());
        assertEquals("Updated problem", afterSingleUpdate.problemStatement());
        assertEquals("Automated portal", afterSingleUpdate.solutionSummary());

        // 5. Explicitly clear one V17 property (Optional.empty()) while preserving others
        ProjectResponse afterClear = service.update(created.id(), new ProjectRequest(
            "Case Study App v2", "case-study-app", "Updated short", "Full", "Web App",
            null, "https://example.com", null, null, null, true, ProjectStatus.PUBLISHED,
            Set.of("React"), List.of(),
            Optional.empty(), null, null, null, null
        ));
        assertNull(afterClear.clientName());
        assertEquals("Full-Stack Engineering", afterClear.roleSummary());
        assertEquals("Updated problem", afterClear.problemStatement());

        // 6. Fetch by slug returns preserved + cleared values accurately
        ProjectResponse fetched = service.getPublishedProjectBySlug("case-study-app");
        assertNull(fetched.clientName());
        assertEquals("Updated problem", fetched.problemStatement());
        assertEquals("Faster order processing", fetched.outcomeMetrics());

        // 7. Jackson JSON deserialization distinguishes omitted vs explicit null vs value
        ObjectMapper mapper = new ObjectMapper().registerModule(new Jdk8Module());
        String json = """
            {
              "title": "JSON Test",
              "slug": "json-test",
              "shortDescription": "Short",
              "featured": false,
              "technologies": ["Java"],
              "clientName": null,
              "roleSummary": "Engineering"
            }
            """;
        ProjectRequest parsed = mapper.readValue(json, ProjectRequest.class);
        assertNotNull(parsed.clientName());
        assertTrue(parsed.clientName().isEmpty()); // explicit null -> clear
        assertNotNull(parsed.roleSummary());
        assertEquals("Engineering", parsed.roleSummary().orElseThrow());
        assertNull(parsed.problemStatement()); // omitted -> preserve
    }

    private ProjectSummaryProjection projection(UUID id, String title, String slug, boolean featured) {
        Instant now = Instant.now();
        return new ProjectSummaryProjection() {
            @Override public UUID getId() { return id; }
            @Override public String getTitle() { return title; }
            @Override public String getSlug() { return slug; }
            @Override public String getShortDescription() { return "Short summary"; }
            @Override public String getCategory() { return "Web App"; }
            @Override public String getThumbnailUrl() { return "https://res.cloudinary.com/demo/image/upload/v1/a.jpg"; }
            @Override public String getLiveUrl() { return "https://webora.example"; }
            @Override public String getGithubUrl() { return null; }
            @Override public LocalDate getStartDate() { return LocalDate.of(2025, 1, 1); }
            @Override public LocalDate getCompletionDate() { return LocalDate.of(2025, 3, 1); }
            @Override public String getClientName() { return "Acme Retail"; }
            @Override public String getRoleSummary() { return "Full-stack delivery"; }
            @Override public String getProblemStatement() { return "Legacy checkout bottleneck"; }
            @Override public boolean isFeatured() { return featured; }
            @Override public ProjectStatus getStatus() { return ProjectStatus.PUBLISHED; }
            @Override public Instant getCreatedAt() { return now; }
            @Override public Instant getUpdatedAt() { return now; }
        };
    }
}
