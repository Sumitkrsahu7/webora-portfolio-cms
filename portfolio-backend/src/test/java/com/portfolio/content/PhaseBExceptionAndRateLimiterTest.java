package com.portfolio.content;

import com.portfolio.config.GlobalExceptionHandler;
import com.portfolio.project.ProjectStatus;
import jakarta.validation.Valid;
import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.*;

import java.lang.reflect.Proxy;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class PhaseBExceptionAndRateLimiterTest {

    @RestController
    @RequestMapping("/test-probe")
    static class ExceptionProbeController {
        @GetMapping("/projects/{id}")
        String byId(@PathVariable UUID id) { return id.toString(); }

        @GetMapping("/paged")
        String paged(@RequestParam int page, @RequestParam(required = false) ProjectStatus status) {
            return page + "-" + status;
        }

        @PostMapping("/upload")
        String upload(@RequestPart("file") org.springframework.web.multipart.MultipartFile file) {
            return file.getOriginalFilename();
        }

        @PostMapping("/unique-conflict")
        void uniqueConflict() {
            SQLException sqlEx = new SQLException("Violation of UNIQUE KEY constraint 'UQ_projects_slug'", "23505", 2627);
            throw new DataIntegrityViolationException("could not execute statement",
                new ConstraintViolationException("unique", sqlEx, ConstraintViolationException.ConstraintKind.UNIQUE, "UQ_projects_slug"));
        }

        @PostMapping("/fk-conflict")
        void fkConflict() {
            SQLException sqlEx = new SQLException("DELETE statement conflicted with the REFERENCE constraint \"FK_foo\"", "23000", 547);
            throw new DataIntegrityViolationException("fk violation", sqlEx);
        }

        @PostMapping("/fk-insert-conflict")
        void fkInsertConflict() {
            SQLException sqlEx = new SQLException(
                "The INSERT statement conflicted with the FOREIGN KEY constraint \"FK_project_images_project\". The conflict occurred in database \"webora_db\", table \"dbo.projects\", column 'id'.",
                "23000",
                547
            );
            throw new DataIntegrityViolationException("fk insert violation", sqlEx);
        }

        @PostMapping("/check-constraint-547")
        void checkConstraint547() {
            SQLException sqlEx = new SQLException(
                "The UPDATE statement conflicted with the CHECK constraint \"CHK_project_status\". The conflict occurred in database \"webora_db\", table \"dbo.projects\", column 'status'.",
                "23000",
                547
            );
            throw new DataIntegrityViolationException("check violation", sqlEx);
        }

        @PostMapping("/not-null-515")
        void notNull515() {
            SQLException sqlEx = new SQLException("Cannot insert the value NULL into column 'title', table 'dbo.projects'", "23000", 515);
            throw new DataIntegrityViolationException("not null violation", sqlEx);
        }

        @PostMapping("/truncation-2628")
        void truncation2628() {
            SQLException sqlEx = new SQLException("String or binary data would be truncated in table 'dbo.projects', column 'slug'.", "22001", 2628);
            throw new DataIntegrityViolationException("truncation violation", sqlEx);
        }

        @PostMapping("/ambiguous-547")
        void ambiguous547() {
            SQLException sqlEx = new SQLException("Localized error 547 on dbo.projects", "23000", 547);
            throw new DataIntegrityViolationException("ambiguous 547", sqlEx);
        }

        @PostMapping("/unknown-integrity")
        void unknownIntegrity() {
            throw new DataIntegrityViolationException("SELECT * FROM dbo.projects WHERE internal_col = 1");
        }

        @PostMapping("/body")
        String body(@Valid @RequestBody ProbePayload payload) { return payload.name(); }
    }

    record ProbePayload(@jakarta.validation.constraints.NotBlank String name, ProjectStatus status) {}

    @Test
    void exceptionHandlerMapsIntegrityMvcAndValidationErrorsWithoutLeakingSqlDetails() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new ExceptionProbeController())
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();

        // Duplicate unique key -> 409 Conflict, no table/constraint leak
        mockMvc.perform(post("/test-probe/unique-conflict"))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.status").value(409))
            .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("UQ_projects_slug"))));

        // FK conflict (DELETE REFERENCE & INSERT FOREIGN KEY) -> 409 Conflict without SQL leaks
        mockMvc.perform(post("/test-probe/fk-conflict"))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.status").value(409))
            .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("FK_foo"))));

        mockMvc.perform(post("/test-probe/fk-insert-conflict"))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.status").value(409))
            .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("FK_project_images_project"))))
            .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("webora_db"))));

        // CHECK constraint (547), NOT NULL (515), and truncation (2628) -> 400 Bad Request without SQL leaks
        mockMvc.perform(post("/test-probe/check-constraint-547"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.status").value(400))
            .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("CHK_project_status"))))
            .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("dbo.projects"))));

        mockMvc.perform(post("/test-probe/not-null-515"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.status").value(400))
            .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("dbo.projects"))));

        mockMvc.perform(post("/test-probe/truncation-2628"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.status").value(400))
            .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("dbo.projects"))));

        // Ambiguous 547 without FK or CHECK classification -> safe 500 without SQL leak
        mockMvc.perform(post("/test-probe/ambiguous-547"))
            .andExpect(status().isInternalServerError())
            .andExpect(jsonPath("$.status").value(500))
            .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("dbo.projects"))));

        // Unclassified DataIntegrityViolationException -> safe 500 without SQL leak
        mockMvc.perform(post("/test-probe/unknown-integrity"))
            .andExpect(status().isInternalServerError())
            .andExpect(jsonPath("$.status").value(500))
            .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("dbo.projects"))));

        // Invalid UUID path variable -> 400 Bad Request
        mockMvc.perform(get("/test-probe/projects/not-a-valid-uuid"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.status").value(400));

        // Invalid numeric query parameter -> 400 Bad Request
        mockMvc.perform(get("/test-probe/paged?page=abc"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.status").value(400));

        // Missing required query parameter -> 400 Bad Request
        mockMvc.perform(get("/test-probe/paged"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.status").value(400));

        // Invalid enum in query param -> 400 Bad Request
        mockMvc.perform(get("/test-probe/paged?page=0&status=INVALID"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.status").value(400));

        // Missing multipart part -> 400 Bad Request
        mockMvc.perform(multipart("/test-probe/upload"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.status").value(400));

        // Invalid HTTP method -> 405 Method Not Allowed
        mockMvc.perform(get("/test-probe/unique-conflict"))
            .andExpect(status().isMethodNotAllowed())
            .andExpect(jsonPath("$.status").value(405));

        // Invalid enum inside JSON body -> 400 Bad Request
        mockMvc.perform(post("/test-probe/body")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Valid\",\"status\":\"NOT_A_STATUS\"}"))
            .andExpect(status().isBadRequest());

        // Bean Validation failure -> 400 with errors map
        mockMvc.perform(post("/test-probe/body")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"   \",\"status\":\"DRAFT\"}"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.errors.name").exists());
    }

    @Test
    void inquiryRateLimiterEnforcesConcurrencyMemoryBoundsWindowExpiryAndRetryAfter() throws Exception {
        InquiryRepository repo = (InquiryRepository) Proxy.newProxyInstance(
            InquiryRepository.class.getClassLoader(),
            new Class<?>[]{InquiryRepository.class},
            (proxy, method, args) -> {
                if ("save".equals(method.getName())) {
                    return args[0];
                }
                throw new UnsupportedOperationException(method.getName());
            }
        );

        MutableClock clock = new MutableClock(Instant.parse("2026-12-02T03:00:00Z"));
        InquiryController controller = new InquiryController(
            repo, null, null, 6, Duration.ofMinutes(10), 15, clock
        );

        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(controller)
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();

        String validBody = """
            {"name":"Customer","email":"c@example.com","subject":"Project","message":"Need storefront"}
            """;

        // 1. Concurrent submissions from one IP cannot exceed limit 6 even with spoofed X-Forwarded-For headers
        ExecutorService pool = Executors.newFixedThreadPool(10);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger created = new AtomicInteger();
        AtomicInteger rejected = new AtomicInteger();
        List<Future<?>> futures = new ArrayList<>();

        for (int i = 0; i < 12; i++) {
            final int idx = i;
            futures.add(pool.submit(() -> {
                start.await();
                int status = mockMvc.perform(post("/api/public/inquiries")
                        .with(req -> {
                            req.setRemoteAddr("198.51.100.40");
                            return req;
                        })
                        .header("X-Forwarded-For", "10.0.0." + idx)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validBody))
                    .andReturn().getResponse().getStatus();
                if (status == 201) {
                    created.incrementAndGet();
                } else if (status == 429) {
                    rejected.incrementAndGet();
                }
                return null;
            }));
        }
        start.countDown();
        for (Future<?> f : futures) {
            f.get(5, TimeUnit.SECONDS);
        }
        pool.shutdownNow();

        assertEquals(6, created.get());
        assertEquals(6, rejected.get());

        // 2. Subsequent HTTP request receives 429 + Retry-After header
        mockMvc.perform(post("/api/public/inquiries")
                .with(req -> {
                    req.setRemoteAddr("198.51.100.40");
                    return req;
                })
                .contentType(MediaType.APPLICATION_JSON)
                .content(validBody))
            .andExpect(status().isTooManyRequests())
            .andExpect(header().exists("Retry-After"));

        // 3. Random IP flood remains strictly bounded to maxTrackedIps (15)
        for (int i = 0; i < 40; i++) {
            final String ip = "192.0.2." + i;
            mockMvc.perform(post("/api/public/inquiries")
                    .with(req -> {
                        req.setRemoteAddr(ip);
                        return req;
                    })
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(validBody))
                .andExpect(status().isCreated());
        }
        assertTrue(controller.getTrackedBucketCount() <= 15);

        // 4. After 10-minute window expires, original IP can submit again
        clock.advance(Duration.ofMinutes(10).plusSeconds(1));
        mockMvc.perform(post("/api/public/inquiries")
                .with(req -> {
                    req.setRemoteAddr("198.51.100.40");
                    return req;
                })
                .contentType(MediaType.APPLICATION_JSON)
                .content(validBody))
            .andExpect(status().isCreated());
    }

    private static final class MutableClock extends Clock {
        private Instant current;

        private MutableClock(Instant initial) { this.current = initial; }
        void advance(Duration d) { this.current = this.current.plus(d); }

        @Override public ZoneOffset getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(java.time.ZoneId zone) { return this; }
        @Override public Instant instant() { return current; }
    }
}
