package com.portfolio.validation;

import com.portfolio.config.DeploymentSecurityValidator;
import com.portfolio.config.GlobalExceptionHandler;
import com.portfolio.project.*;
import com.portfolio.storage.ImageStorageService;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.lang.reflect.Proxy;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PhaseASecurityAndValidationTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    private record UrlProbe(
        @OptionalSafeUrl String relativeAllowedUrl,
        @OptionalSafeUrl(allowRelative = false) String externalOnlyUrl
    ) {}

    @Test
    void optionalSafeUrlValidatorAcceptsSafeUrlsAndBlocksBackslashProtocolRelativeAndControlChars() {
        // Valid cases
        assertTrue(validator.validate(new UrlProbe("https://example.com", "https://www.example.com/path")).isEmpty());
        assertTrue(validator.validate(new UrlProbe("/uploads/resume.pdf", null)).isEmpty());
        assertTrue(validator.validate(new UrlProbe("/assets/image.webp", "https://example.com")).isEmpty());
        assertTrue(validator.validate(new UrlProbe("", "   ")).isEmpty());
        assertTrue(validator.validate(new UrlProbe(null, null)).isEmpty());

        // Invalid relative / bypass / dangerous schemes / control chars
        List<String> unsafeInputs = List.of(
            "//evil.com",
            "/\\evil.com",
            "/assets\\image.webp",
            "https://example.com\\path",
            "https://example.com/\r\nSet-Cookie: a=b",
            "https://example.com/\tpath",
            "javascript:alert(1)",
            "data:text/html,<script>alert(1)</script>",
            "file:///etc/passwd"
        );

        for (String bad : unsafeInputs) {
            Set<ConstraintViolation<UrlProbe>> relViolations = validator.validate(new UrlProbe(bad, null));
            assertFalse(relViolations.isEmpty(), "Expected relative-allowed URL check to reject: " + bad);

            Set<ConstraintViolation<UrlProbe>> extViolations = validator.validate(new UrlProbe(null, bad));
            assertFalse(extViolations.isEmpty(), "Expected external-only URL check to reject: " + bad);
        }

        // Relative path rejected when allowRelative=false
        assertFalse(validator.validate(new UrlProbe(null, "/uploads/resume.pdf")).isEmpty());
    }

    @Test
    void projectRequestValidationAndPresenceOptionalDeserializerRejectNullImagesAndNonStringTokens() throws Exception {
        Map<UUID, Project> store = new ConcurrentHashMap<>();
        ProjectRepository repo = (ProjectRepository) Proxy.newProxyInstance(
            ProjectRepository.class.getClassLoader(),
            new Class<?>[]{ProjectRepository.class},
            (proxy, method, args) -> switch (method.getName()) {
                case "existsBySlug" -> store.values().stream().anyMatch(p -> p.getSlug().equals(args[0]));
                case "existsBySlugAndIdNot" -> store.values().stream()
                    .anyMatch(p -> p.getSlug().equals(args[0]) && !p.getId().equals(args[1]));
                case "save", "saveAndFlush" -> {
                    Project p = (Project) args[0];
                    if (p.getId() == null) {
                        ReflectionTestUtils.setField(p, "id", UUID.randomUUID());
                    }
                    store.put(p.getId(), p);
                    yield p;
                }
                case "findById" -> Optional.ofNullable(store.get(args[0]));
                default -> throw new UnsupportedOperationException(method.getName());
            }
        );

        // Seed one project directly through service
        ProjectService projectService = new ProjectService(repo);
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new AdminProjectController(projectService))
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();

        // 1. images: null and images: [] are accepted cleanly
        mockMvc.perform(post("/api/admin/projects")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "title": "Null Images OK",
                      "slug": "null-images-ok",
                      "shortDescription": "Valid project",
                      "images": null,
                      "clientName": "Acme Corp"
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.clientName").value("Acme Corp"));

        mockMvc.perform(post("/api/admin/projects")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "title": "Empty Images OK",
                      "slug": "empty-images-ok",
                      "shortDescription": "Valid project",
                      "images": [],
                      "clientName": "   "
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.clientName").value(org.hamcrest.Matchers.nullValue()));

        UUID seededId = store.values().stream()
            .filter(p -> "null-images-ok".equals(p.getSlug()))
            .findFirst().orElseThrow().getId();

        // 2. images: [null] returns structured 400 validation error instead of 500 NPE
        mockMvc.perform(post("/api/admin/projects")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "title": "Null Element Image",
                      "slug": "null-element-image",
                      "shortDescription": "Has null array item",
                      "images": [null]
                    }
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.status").value(400))
            .andExpect(jsonPath("$.errors").isMap());

        // 3. Invalid image entry URL is rejected cleanly with 400
        mockMvc.perform(post("/api/admin/projects")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "title": "Bad Image Entry",
                      "slug": "bad-image-entry",
                      "shortDescription": "Has unsafe url",
                      "images": [{"imageUrl": "/\\\\evil.com", "altText": "Bad", "displayOrder": 0}]
                    }
                    """))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.errors").isMap());

        // 4. Optional string omitted preserves existing DB value; explicit null clears it
        mockMvc.perform(put("/api/admin/projects/" + seededId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "title": "Null Images Updated",
                      "slug": "null-images-ok",
                      "shortDescription": "Omitted clientName preserves Acme Corp"
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.clientName").value("Acme Corp"));

        mockMvc.perform(put("/api/admin/projects/" + seededId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "title": "Null Images Cleared",
                      "slug": "null-images-ok",
                      "shortDescription": "Explicit null clears clientName",
                      "clientName": null
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.clientName").value(org.hamcrest.Matchers.nullValue()));

        // 5. Object, array, number, and boolean for optional string fields must fail with 400
        for (String badJsonValue : List.of("{\"nested\":true}", "[\"item\"]", "12345", "true")) {
            mockMvc.perform(put("/api/admin/projects/" + seededId)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                        {
                          "title": "Bad Optional Type",
                          "slug": "null-images-ok",
                          "shortDescription": "Should return 400",
                          "clientName": %s
                        }
                        """.formatted(badJsonValue)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
        }
    }

    @Test
    void uploadAndSqlServerTlsFailSafelyInProductionWhileLocalRemainsConvenient() {
        // Blank upload provider fails fast
        assertThrows(IllegalStateException.class, () ->
            new ImageStorageService("uploads", "", "", "", "")
        );

        // Cloudinary missing credentials fails fast without exposing secrets
        IllegalStateException missingCloudEx = assertThrows(IllegalStateException.class, () ->
            new ImageStorageService("uploads", "cloudinary", "my-cloud", "", "")
        );
        assertTrue(missingCloudEx.getMessage().contains("Cloudinary"));

        // Local profile allows localhost trustServerCertificate=true and local uploads
        MockEnvironment localEnv = new MockEnvironment().withProperty("spring.profiles.active", "local");
        assertDoesNotThrow(() -> new DeploymentSecurityValidator(
            localEnv,
            "jdbc:sqlserver://localhost:1433;databaseName=PortfolioCMS;encrypt=true;trustServerCertificate=true",
            "local"
        ).validateConfiguration());

        // Production context rejects local upload provider
        MockEnvironment prodEnv = new MockEnvironment().withProperty("RENDER", "true");
        assertThrows(IllegalStateException.class, () -> new DeploymentSecurityValidator(
            prodEnv,
            "jdbc:sqlserver://prod-sql.monsterasp.net:1433;databaseName=PortfolioCMS;encrypt=true;trustServerCertificate=false",
            "local"
        ).validateConfiguration());

        // Production context rejects trustServerCertificate=true or missing trustServerCertificate=false / encrypt=true
        for (String unsafeUrl : List.of(
            "jdbc:sqlserver://prod-sql.monsterasp.net:1433;databaseName=PortfolioCMS;encrypt=true;trustServerCertificate=true",
            "jdbc:sqlserver://prod-sql.monsterasp.net:1433;databaseName=PortfolioCMS;encrypt=true",
            "jdbc:sqlserver://prod-sql.monsterasp.net:1433;databaseName=PortfolioCMS;encrypt=false;trustServerCertificate=false"
        )) {
            assertThrows(IllegalStateException.class, () -> new DeploymentSecurityValidator(
                prodEnv,
                unsafeUrl,
                "cloudinary"
            ).validateConfiguration(), "Expected production validator to reject JDBC URL: " + unsafeUrl);
        }

        // Valid production configuration passes
        assertDoesNotThrow(() -> new DeploymentSecurityValidator(
            prodEnv,
            "jdbc:sqlserver://prod-sql.monsterasp.net:1433;databaseName=PortfolioCMS;encrypt=true;trustServerCertificate=false",
            "cloudinary"
        ).validateConfiguration());
    }
}
