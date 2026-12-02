package com.portfolio.integration;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jdk8.Jdk8Module;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.portfolio.config.GlobalExceptionHandler;
import com.portfolio.content.*;
import com.portfolio.project.*;
import com.portfolio.storage.ImageStorageService;
import com.portfolio.storage.MediaAssetLifecycleService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.lang.reflect.Proxy;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Stream;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * End-to-end API JSON contract tests (C1-C7) verifying Spring MVC serialization,
 * validation error structure, summary projections, pagination, gallery persistence,
 * site profile fields, experience CSV format, and inquiry limits.
 */
class PhaseCApiContractTest {

    private static final byte[] MINIMAL_PNG = new byte[]{
        (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
        0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52
    };

    private static <T> T repoProxy(Class<T> iface, java.lang.reflect.InvocationHandler handler) {
        return iface.cast(Proxy.newProxyInstance(
            iface.getClassLoader(),
            new Class<?>[]{iface},
            (p, m, a) -> {
                if (m.getDeclaringClass() == Object.class) {
                    return switch (m.getName()) {
                        case "hashCode" -> System.identityHashCode(p);
                        case "equals" -> p == (a != null && a.length > 0 ? a[0] : null);
                        case "toString" -> iface.getSimpleName() + "$ContractProxy";
                        default -> null;
                    };
                }
                return handler.invoke(p, m, a);
            }
        ));
    }

    @Test
    void verifiesExperienceCsvProjectSummaryPaginationGalleryProfileAndQuoteContracts(@TempDir Path uploadDir) throws Exception {
        Map<UUID, Project> projects = new ConcurrentHashMap<>();
        Map<UUID, Experience> experiences = new ConcurrentHashMap<>();
        Map<UUID, SiteProfile> profiles = new ConcurrentHashMap<>();
        Map<UUID, TeamMember> teamMembers = new ConcurrentHashMap<>();
        Map<UUID, Testimonial> testimonials = new ConcurrentHashMap<>();
        Map<UUID, Inquiry> inquiries = new ConcurrentHashMap<>();

        ImageStorageService storage = new ImageStorageService(uploadDir.toString(), "local", "", "", "");
        ImageStorageService.StoredImage thumb = storage.store(new MockMultipartFile("file", "t.png", "image/png", MINIMAL_PNG));
        ImageStorageService.StoredImage screen1 = storage.store(new MockMultipartFile("file", "s1.png", "image/png", MINIMAL_PNG));
        ImageStorageService.StoredImage screen2 = storage.store(new MockMultipartFile("file", "s2.png", "image/png", MINIMAL_PNG));

        ProjectRepository projectRepo = repoProxy(ProjectRepository.class, (p, m, a) -> switch (m.getName()) {
            case "existsBySlug" -> projects.values().stream().anyMatch(it -> it.getSlug().equals(a[0]));
            case "existsBySlugAndIdNot" -> projects.values().stream()
                .anyMatch(it -> it.getSlug().equals(a[0]) && !it.getId().equals(a[1]));
            case "save", "saveAndFlush" -> {
                Project pr = (Project) a[0];
                if (pr.getId() == null) {
                    org.springframework.test.util.ReflectionTestUtils.setField(pr, "id", UUID.randomUUID());
                    org.springframework.test.util.ReflectionTestUtils.setField(pr, "createdAt", Instant.now());
                }
                org.springframework.test.util.ReflectionTestUtils.setField(pr, "updatedAt", Instant.now());
                projects.put(pr.getId(), pr);
                yield pr;
            }
            case "findById" -> Optional.ofNullable(projects.get(a[0]));
            case "findBySlugAndStatus" -> projects.values().stream()
                .filter(it -> it.getSlug().equals(a[0]) && it.getStatus() == a[1])
                .findFirst();
            case "findAllByOrderByCreatedAtDesc" -> {
                Pageable pageReq = (Pageable) a[0];
                List<Project> all = projects.values().stream()
                    .sorted(Comparator.comparing(Project::getCreatedAt).reversed())
                    .toList();
                yield slicePage(all, pageReq);
            }
            case "findAllByStatusOrderByCreatedAtDesc" -> {
                ProjectStatus st = (ProjectStatus) a[0];
                Pageable pageReq = (Pageable) a[1];
                List<Project> filtered = projects.values().stream()
                    .filter(it -> it.getStatus() == st)
                    .sorted(Comparator.comparing(Project::getCreatedAt).reversed())
                    .toList();
                yield slicePage(filtered, pageReq);
            }
            case "findSummaryByStatus" -> {
                Stream<Project> matched = projects.values().stream()
                    .filter(it -> it.getStatus() == a[0])
                    .sorted(Comparator.comparing(Project::getCreatedAt).reversed());
                if (a.length > 1 && a[1] instanceof Pageable pageReq) {
                    matched = matched.skip(pageReq.getOffset()).limit(pageReq.getPageSize());
                }
                yield matched.map(PhaseCApiContractTest::toProjection).toList();
            }
            case "findFeaturedSummaryByStatus" -> projects.values().stream()
                .filter(it -> it.getStatus() == a[0] && it.isFeatured())
                .limit(((Pageable) a[1]).getPageSize())
                .map(PhaseCApiContractTest::toProjection)
                .toList();
            case "findPagedSummaryByStatusAndCategory" -> {
                ProjectStatus st = (ProjectStatus) a[0];
                String cat = (String) a[1];
                Pageable pageReq = (Pageable) a[2];
                List<ProjectSummaryProjection> filtered = projects.values().stream()
                    .filter(it -> it.getStatus() == st && (cat == null || (it.getCategory() != null && it.getCategory().equalsIgnoreCase(cat))))
                    .sorted(Comparator.comparing(Project::getCreatedAt).reversed())
                    .map(PhaseCApiContractTest::toProjection)
                    .toList();
                yield sliceProjectionPage(filtered, pageReq);
            }
            case "findTechnologiesByProjectIds" -> {
                List<UUID> ids = (List<UUID>) a[0];
                List<Object[]> rows = new ArrayList<>();
                for (UUID id : ids) {
                    Project pr = projects.get(id);
                    if (pr != null) {
                        for (String tech : pr.getTechnologies()) {
                            rows.add(new Object[]{id, tech});
                        }
                    }
                }
                yield rows;
            }
            case "existsThumbnailReferencing" -> false;
            case "existsProjectImageReferencing" -> false;
            default -> throw new UnsupportedOperationException(m.getName());
        });

        ExperienceRepository expRepo = repoProxy(ExperienceRepository.class, (p, m, a) -> switch (m.getName()) {
            case "save", "saveAndFlush" -> {
                Experience e = (Experience) a[0];
                experiences.put(e.getId(), e);
                yield e;
            }
            case "findById" -> Optional.ofNullable(experiences.get(a[0]));
            case "findAllByOrderByDisplayOrderAscStartDateDesc" -> new ArrayList<>(experiences.values());
            case "findByPublishedTrueOrderByDisplayOrderAscStartDateDesc" ->
                experiences.values().stream().filter(Experience::isPublished).toList();
            default -> throw new UnsupportedOperationException(m.getName());
        });

        SiteProfileRepository profileRepo = repoProxy(SiteProfileRepository.class, (p, m, a) -> switch (m.getName()) {
            case "findById" -> Optional.ofNullable(profiles.get(a[0]));
            case "save", "saveAndFlush" -> {
                SiteProfile sp = (SiteProfile) a[0];
                profiles.put(sp.getId(), sp);
                yield sp;
            }
            case "existsMediaReferencing" -> false;
            default -> throw new UnsupportedOperationException(m.getName());
        });

        TeamMemberRepository tmRepo = repoProxy(TeamMemberRepository.class, (p, m, a) -> List.of());
        TestimonialRepository trRepo = repoProxy(TestimonialRepository.class, (p, m, a) -> List.of());
        ServiceRepository srRepo = repoProxy(ServiceRepository.class, (p, m, a) -> List.of());
        PricingPackageRepository ppRepo = repoProxy(PricingPackageRepository.class, (p, m, a) -> List.of());
        InquiryRepository inqRepo = repoProxy(InquiryRepository.class, (p, m, a) -> switch (m.getName()) {
            case "save", "saveAndFlush" -> {
                Inquiry inq = (Inquiry) a[0];
                inquiries.put(inq.getId(), inq);
                yield inq;
            }
            case "findById" -> Optional.ofNullable(inquiries.get(a[0]));
            case "searchAdminInquiries" -> {
                String st = (String) a[0];
                String tp = (String) a[1];
                String pat = (String) a[2];
                Pageable pageReq = (Pageable) a[3];
                String needle = pat == null ? null : pat.substring(1, pat.length() - 1)
                    .replace("!!", "!").replace("!%", "%").replace("!_", "_");
                List<Inquiry> filtered = inquiries.values().stream()
                    .filter(it -> st == null || st.equals(it.getStatus()))
                    .filter(it -> tp == null || tp.equals(it.getInquiryType()))
                    .filter(it -> needle == null || it.getName().toLowerCase(Locale.ROOT).contains(needle)
                        || it.getEmail().toLowerCase(Locale.ROOT).contains(needle)
                        || (it.getSubject() != null && it.getSubject().toLowerCase(Locale.ROOT).contains(needle)))
                    .sorted(Comparator.comparing(Inquiry::getCreatedAt).reversed())
                    .toList();
                yield slicePage(filtered, pageReq);
            }
            case "summarizeCounts" -> {
                long total = inquiries.size();
                long quotes = inquiries.values().stream().filter(it -> "QUOTE".equalsIgnoreCase(it.getInquiryType())).count();
                long n = inquiries.values().stream().filter(it -> "NEW".equalsIgnoreCase(it.getStatus())).count();
                long r = inquiries.values().stream().filter(it -> "READ".equalsIgnoreCase(it.getStatus())).count();
                long rep = inquiries.values().stream().filter(it -> "REPLIED".equalsIgnoreCase(it.getStatus())).count();
                List<Object[]> rows = new ArrayList<>();
                rows.add(new Object[]{total, quotes, n, r, rep});
                yield rows;
            }
            default -> throw new UnsupportedOperationException(m.getName());
        });

        MediaAssetLifecycleService lifecycle = new MediaAssetLifecycleService(storage, projectRepo, profileRepo, tmRepo, trRepo);
        ProjectService projectService = new ProjectService(projectRepo, null, lifecycle);
        ContentManagementService contentService = new ContentManagementService(
            profileRepo, tmRepo, trRepo, srRepo, ppRepo, inqRepo, null, lifecycle
        );

        ObjectMapper objectMapper = new ObjectMapper()
            .registerModule(new Jdk8Module())
            .registerModule(new JavaTimeModule());

        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(
                new AdminProjectController(projectService),
                new PublicProjectController(projectService),
                new ExperienceController(expRepo, contentService),
                new SiteProfileController(contentService),
                new InquiryController(inqRepo, null, contentService, 20, 10L, 100)
            )
            .setMessageConverters(new MappingJackson2HttpMessageConverter(objectMapper))
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();

        // 1. C1 Experience contract: comma-separated String passes, array fails cleanly with 400
        String expPayload = """
            {
              "company": "WEBORA",
              "companyUrl": "https://example.com",
              "roleTitle": "Lead Architect",
              "roleType": "FOUNDER",
              "location": "Remote",
              "startDate": "2024-01-15",
              "currentRole": true,
              "description": "Designed full-stack CMS delivery.",
              "technologies": "Java 21, Spring Boot, React",
              "displayOrder": 1,
              "published": true
            }
            """;
        mockMvc.perform(post("/api/admin/experiences")
                .contentType(MediaType.APPLICATION_JSON)
                .content(expPayload))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.technologies").value("Java 21, Spring Boot, React"));

        String arrayTechPayload = expPayload.replace("\"Java 21, Spring Boot, React\"", "[\"Java 21\"]");
        mockMvc.perform(post("/api/admin/experiences")
                .contentType(MediaType.APPLICATION_JSON)
                .content(arrayTechPayload))
            .andExpect(status().isBadRequest());

        // 2. C2 & C6 Project create/update/gallery/pagination & summary vs detail contract
        String project1Json = """
            {
              "title": "Retail Storefront",
              "slug": "retail-storefront",
              "shortDescription": "Fast storefront for modern retail.",
              "fullDescription": "Detailed architecture narrative omitted from summary.",
              "category": "E-Commerce",
              "thumbnailUrl": "%s",
              "liveUrl": "https://retail.example.com",
              "startDate": "2025-01-01",
              "featured": true,
              "status": "PUBLISHED",
              "technologies": ["React", "Java"],
              "images": [
                { "imageUrl": "%s", "altText": "Catalog View", "displayOrder": 0 },
                { "imageUrl": "%s", "altText": "Checkout Flow", "displayOrder": 1 }
              ],
              "clientName": "Acme Retail",
              "roleSummary": "UI/UX & Full Stack",
              "problemStatement": "Slow legacy cart experience",
              "solutionSummary": "Rebuilt checkout pipeline",
              "outcomeMetrics": "Checkout time halved"
            }
            """.formatted(thumb.url(), screen1.url(), screen2.url());

        mockMvc.perform(post("/api/admin/projects")
                .contentType(MediaType.APPLICATION_JSON)
                .content(project1Json))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.images", hasSize(2)))
            .andExpect(jsonPath("$.images[0].altText").value("Catalog View"))
            .andExpect(jsonPath("$.images[1].displayOrder").value(1));

        // Add 2 more projects to verify pagination (total 3, page size 2 -> 2 pages)
        for (int i = 2; i <= 3; i++) {
            String extra = """
                {
                  "title": "Project %d",
                  "slug": "project-%d",
                  "shortDescription": "Short %d",
                  "featured": false,
                  "status": "%s",
                  "technologies": ["Java"],
                  "images": []
                }
                """.formatted(i, i, i, i == 2 ? "PUBLISHED" : "DRAFT");
            mockMvc.perform(post("/api/admin/projects").contentType(MediaType.APPLICATION_JSON).content(extra))
                .andExpect(status().isCreated());
        }

        // Public summary returns clientName/roleSummary/problemStatement while omitting heavy fullDescription/images
        mockMvc.perform(get("/api/public/projects"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(2)))
            .andExpect(jsonPath("$[?(@.slug=='retail-storefront')].clientName", contains("Acme Retail")))
            .andExpect(jsonPath("$[?(@.slug=='retail-storefront')].roleSummary", contains("UI/UX & Full Stack")))
            .andExpect(jsonPath("$[?(@.slug=='retail-storefront')].problemStatement", contains("Slow legacy cart experience")))
            .andExpect(jsonPath("$[?(@.slug=='retail-storefront')].fullDescription", contains(nullValue())))
            .andExpect(jsonPath("$[?(@.slug=='retail-storefront')].images[0]").doesNotExist());

        // Public detail returns full case study & gallery
        mockMvc.perform(get("/api/public/projects/retail-storefront"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.fullDescription").value("Detailed architecture narrative omitted from summary."))
            .andExpect(jsonPath("$.images", hasSize(2)));

        // Admin pagination & status filter
        mockMvc.perform(get("/api/admin/projects?page=0&size=2"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content", hasSize(2)))
            .andExpect(jsonPath("$.totalElements").value(3))
            .andExpect(jsonPath("$.totalPages").value(2));

        mockMvc.perform(get("/api/admin/projects?page=5&size=2"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content", hasSize(0)))
            .andExpect(jsonPath("$.totalPages").value(2));

        mockMvc.perform(get("/api/admin/projects?page=-1&size=10"))
            .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/admin/projects?page=0&size=101"))
            .andExpect(status().isBadRequest());

        // 3. C6 Profile full roundtrip including differentiatorsJson & resumeUrl
        String profileJson = """
            {
              "name": "WEBORA",
              "headline": "Software Delivery",
              "email": "hello@webora.dev",
              "resumeUrl": "/api/public/uploads/company-deck.pdf",
              "differentiatorsJson": "[{\\"code\\":\\"01\\",\\"title\\":\\"Speed\\",\\"description\\":\\"Fast builds\\"}]",
              "logoUrl": "/api/public/uploads/logo.png"
            }
            """;
        mockMvc.perform(put("/api/admin/profile")
                .contentType(MediaType.APPLICATION_JSON)
                .content(profileJson))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.resumeUrl").value("/api/public/uploads/company-deck.pdf"))
            .andExpect(jsonPath("$.differentiatorsJson", containsString("Speed")));

        // 4. C3 & C7 Inquiry validation error contract (`errors` map + 160-char selectedPackage boundary)
        String maxPkg = "P".repeat(160);
        String overPkg = "P".repeat(161);

        String validQuote = """
            {
              "inquiryType": "QUOTE",
              "name": "Asha",
              "email": "asha@company.in",
              "phone": "+91 98765 43210",
              "selectedPackage": "%s",
              "projectRequirements": "Need a booking site."
            }
            """.formatted(maxPkg);
        mockMvc.perform(post("/api/public/inquiries")
                .contentType(MediaType.APPLICATION_JSON)
                .content(validQuote))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.inquiryType").value("QUOTE"));

        String invalidQuote = """
            {
              "inquiryType": "QUOTE",
              "name": "Asha",
              "email": "bad-email",
              "phone": "abc",
              "selectedPackage": "%s",
              "projectRequirements": "Need a booking site."
            }
            """.formatted(overPkg);
        mockMvc.perform(post("/api/public/inquiries")
                .contentType(MediaType.APPLICATION_JSON)
                .content(invalidQuote))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.errors.email").exists())
            .andExpect(jsonPath("$.errors.phone").exists())
            .andExpect(jsonPath("$.errors.selectedPackage").exists())
            .andExpect(jsonPath("$.fieldErrors").doesNotExist());

        // 5. D2 Server-side pagination for admin inquiries, summary counters & public projects/paged
        mockMvc.perform(get("/api/admin/inquiries?page=0&size=10&inquiryType=QUOTE"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content", hasSize(1)))
            .andExpect(jsonPath("$.totalElements").value(1))
            .andExpect(jsonPath("$.content[0].name").value("Asha"));

        mockMvc.perform(get("/api/admin/inquiries/summary"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.total").value(1))
            .andExpect(jsonPath("$.quotes").value(1))
            .andExpect(jsonPath("$.newCount").value(1));

        mockMvc.perform(get("/api/admin/inquiries?page=-1&size=10"))
            .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/public/projects/paged?page=0&size=2"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalElements").isNumber());

        // 6. D1 Regression: 105 published projects exceed legacy 100-item /api/public/projects cap,
        //    while /api/public/projects/paged exposes every project through page 8.
        for (int i = 4; i <= 106; i++) {
            String bulkProject = """
                {
                  "title": "Bulk Project %d",
                  "slug": "bulk-project-%d",
                  "shortDescription": "Short %d",
                  "featured": false,
                  "status": "PUBLISHED",
                  "technologies": ["React", "Java"],
                  "images": []
                }
                """.formatted(i, i, i);
            mockMvc.perform(post("/api/admin/projects").contentType(MediaType.APPLICATION_JSON).content(bulkProject))
                .andExpect(status().isCreated());
        }

        mockMvc.perform(get("/api/public/projects"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(100)));

        mockMvc.perform(get("/api/public/projects/paged?page=0&size=12"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content", hasSize(12)))
            .andExpect(jsonPath("$.totalElements").value(105))
            .andExpect(jsonPath("$.totalPages").value(9));

        mockMvc.perform(get("/api/public/projects/paged?page=8&size=12"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content", hasSize(9)))
            .andExpect(jsonPath("$.totalElements").value(105))
            .andExpect(jsonPath("$.totalPages").value(9));
    }

    private static <T> Page<T> slicePage(List<T> items, Pageable pageReq) {
        int start = (int) pageReq.getOffset();
        if (start >= items.size()) {
            return new PageImpl<>(List.of(), pageReq, items.size());
        }
        int end = Math.min(start + pageReq.getPageSize(), items.size());
        return new PageImpl<>(items.subList(start, end), pageReq, items.size());
    }

    private static Page<ProjectSummaryProjection> sliceProjectionPage(List<ProjectSummaryProjection> items, Pageable pageReq) {
        return slicePage(items, pageReq);
    }

    private static ProjectSummaryProjection toProjection(Project p) {
        return new ProjectSummaryProjection() {
            @Override public UUID getId() { return p.getId(); }
            @Override public String getTitle() { return p.getTitle(); }
            @Override public String getSlug() { return p.getSlug(); }
            @Override public String getShortDescription() { return p.getShortDescription(); }
            @Override public String getCategory() { return p.getCategory(); }
            @Override public String getThumbnailUrl() { return p.getThumbnailUrl(); }
            @Override public String getLiveUrl() { return p.getLiveUrl(); }
            @Override public String getGithubUrl() { return p.getGithubUrl(); }
            @Override public LocalDate getStartDate() { return p.getStartDate(); }
            @Override public LocalDate getCompletionDate() { return p.getCompletionDate(); }
            @Override public String getClientName() { return p.getClientName(); }
            @Override public String getRoleSummary() { return p.getRoleSummary(); }
            @Override public String getProblemStatement() { return p.getProblemStatement(); }
            @Override public boolean isFeatured() { return p.isFeatured(); }
            @Override public ProjectStatus getStatus() { return p.getStatus(); }
            @Override public Instant getCreatedAt() { return p.getCreatedAt(); }
            @Override public Instant getUpdatedAt() { return p.getUpdatedAt(); }
        };
    }
}
