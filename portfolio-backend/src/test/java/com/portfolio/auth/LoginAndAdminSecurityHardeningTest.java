package com.portfolio.auth;

import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockServletContext;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

import com.portfolio.config.GlobalExceptionHandler;
import com.portfolio.config.SecurityConfig;

import java.lang.reflect.Proxy;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.locks.ReentrantLock;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class LoginAndAdminSecurityHardeningTest {

    private static final String TEST_SECRET = Base64.getEncoder()
        .encodeToString("0123456789abcdef0123456789abcdef".getBytes(StandardCharsets.UTF_8));

    @AfterEach
    void clearSecurity() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void dualBucketRateLimiterPreventsCrossIpDosAndBogusEmailEvictionAndRespectsExpiry() {
        MutableClock clock = new MutableClock(Instant.parse("2026-12-01T10:00:00Z"));
        LoginAttemptService service = new LoginAttemptService(clock, 5, 10, 900_000L, 12);

        String victimEmail = "Owner@Webora.Dev";
        String attackerIp = "198.51.100.10";
        String legitimateIp = "203.0.113.50";

        // 5 failures lock out victim on attackerIp, NOT on legitimateIp (no easy account-wide DoS)
        for (int i = 0; i < 5; i++) {
            service.recordFailure(attackerIp, victimEmail);
        }
        assertTrue(service.getRetryAfterSeconds(attackerIp, "owner@webora.dev") > 0);
        assertEquals(0, service.getRetryAfterSeconds(legitimateIp, victimEmail));

        // Flooding bogus emails from another IP cannot evict the active lockout while map hits cap (12)
        for (int i = 0; i < 40; i++) {
            service.recordFailure("192.0.2." + i, "bogus" + i + "@evil.test");
        }
        assertTrue(service.getTrackedAccountBucketCount() <= 12);
        assertTrue(service.getTrackedIpBucketCount() <= 12);
        assertTrue(service.getRetryAfterSeconds(attackerIp, victimEmail) > 0);

        // One IP attacking multiple emails is throttled at IP threshold (10)
        String sprayIp = "198.51.100.99";
        for (int i = 0; i < 10; i++) {
            service.recordFailure(sprayIp, "target" + i + "@webora.dev");
        }
        assertTrue(service.getRetryAfterSeconds(sprayIp, "fresh@webora.dev") > 0);

        // Window expiration clears lockout
        clock.advanceMillis(900_001L);
        assertEquals(0, service.getRetryAfterSeconds(attackerIp, victimEmail));
        assertEquals(0, service.getRetryAfterSeconds(sprayIp, "fresh@webora.dev"));
    }

    @Test
    void concurrentFailuresCannotBypassRateLimitThreshold() throws Exception {
        LoginAttemptService service = new LoginAttemptService(Clock.systemUTC(), 5, 20, 900_000L, 100);
        AuthenticationManager alwaysFail = authentication -> {
            throw new BadCredentialsException("bad");
        };
        AuthService authService = new AuthService(alwaysFail, new JwtService(TEST_SECRET, 900_000L), service);

        int threads = 16;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch ready = new CountDownLatch(1);
        AtomicInteger authFailures = new AtomicInteger();
        AtomicInteger rateLimited = new AtomicInteger();

        List<Future<?>> futures = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            futures.add(pool.submit(() -> {
                ready.await();
                try {
                    authService.login(new LoginRequest("admin@webora.dev", "wrong"), "198.51.100.77");
                } catch (LoginRateLimitException ex) {
                    rateLimited.incrementAndGet();
                } catch (BadCredentialsException ex) {
                    authFailures.incrementAndGet();
                }
                return null;
            }));
        }
        ready.countDown();
        for (Future<?> f : futures) {
            f.get(5, TimeUnit.SECONDS);
        }
        pool.shutdownNow();

        assertTrue(service.getRetryAfterSeconds("198.51.100.77", "admin@webora.dev") > 0);
        assertEquals(16, authFailures.get() + rateLimited.get());
        assertTrue(rateLimited.get() > 0);
    }

    @Test
    void spoofedXForwardedForDoesNotBypassIpThrottlingAndCorsExposesRetryAfter() throws Exception {
        LoginAttemptService service = new LoginAttemptService(Clock.systemUTC(), 5, 6, 900_000L, 100);
        AuthenticationManager alwaysFail = authentication -> {
            throw new BadCredentialsException("bad");
        };
        JwtService jwtService = new JwtService(TEST_SECRET, 900_000L);
        AuthService authService = new AuthService(alwaysFail, jwtService, service);
        AuthController authController = new AuthController(authService);

        WebSecurityMarker.jwtServiceBean = jwtService;
        WebSecurityMarker.authControllerBean = authController;

        try (AnnotationConfigWebApplicationContext context = new AnnotationConfigWebApplicationContext()) {
            context.setEnvironment(new MockEnvironment()
                .withProperty("springdoc.swagger-ui.enabled", "false")
                .withProperty("app.cors.frontend-origin", "https://webora.vercel.app")
                .withProperty("app.cors.admin-origin", "https://admin.webora.vercel.app"));
            context.setServletContext(new MockServletContext());
            context.register(WebSecurityMarker.class);
            context.refresh();

            MockMvc mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();

            // 6 failures with rotating spoofed X-Forwarded-For values from same remoteAddr
            for (int i = 0; i < 6; i++) {
                mockMvc.perform(post("/api/auth/login")
                        .with(req -> {
                            req.setRemoteAddr("198.51.100.200");
                            return req;
                        })
                        .header("X-Forwarded-For", "10.0.0." + i)
                        .contentType("application/json")
                        .content("{\"email\":\"target" + i + "@webora.dev\",\"password\":\"wrongpass123\"}"))
                    .andExpect(status().isUnauthorized());
            }

            // 7th attempt with yet another spoofed X-Forwarded-For from same remoteAddr is still throttled
            mockMvc.perform(post("/api/auth/login")
                    .with(req -> {
                        req.setRemoteAddr("198.51.100.200");
                        return req;
                    })
                    .header("Origin", "https://admin.webora.vercel.app")
                    .header("X-Forwarded-For", "172.16.0.99")
                    .contentType("application/json")
                    .content("{\"email\":\"fresh@webora.dev\",\"password\":\"wrongpass123\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER));

            // CORS preflight / expose headers includes Retry-After
            mockMvc.perform(options("/api/auth/login")
                    .header("Origin", "https://admin.webora.vercel.app")
                    .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Expose-Headers", org.hamcrest.Matchers.containsString("Retry-After")));
        }
    }

    @Test
    void concurrentDisablingCannotLeaveZeroSuperAdminsAndDisabledUserTokensStayRevokedAfterReenable() throws Exception {
        AdminUser super1 = new AdminUser("super1@webora.dev", "$2a$10$hash1", "SUPER_ADMIN");
        AdminUser super2 = new AdminUser("super2@webora.dev", "$2a$10$hash2", "SUPER_ADMIN");
        AdminUser regular = new AdminUser("admin@webora.dev", "$2a$10$hash3", "ADMIN");

        Map<UUID, AdminUser> store = new ConcurrentHashMap<>();
        store.put(super1.getId(), super1);
        store.put(super2.getId(), super2);
        store.put(regular.getId(), regular);

        ReentrantLock dbRowLock = new ReentrantLock();
        CountDownLatch twoLockersEntered = new CountDownLatch(2);

        AdminUserRepository repo = (AdminUserRepository) Proxy.newProxyInstance(
            AdminUserRepository.class.getClassLoader(),
            new Class<?>[]{AdminUserRepository.class},
            (proxy, method, args) -> switch (method.getName()) {
                case "findEnabledByRoleForUpdate" -> {
                    // Simulate SQL Server PESSIMISTIC_WRITE serialization across concurrent transactions
                    dbRowLock.lock();
                    yield store.values().stream()
                        .filter(u -> args[0].equals(u.getRole()) && u.isEnabled())
                        .sorted(Comparator.comparing(AdminUser::getId))
                        .toList();
                }
                case "findByIdForUpdate", "findById" -> Optional.ofNullable(store.get(args[0]));
                case "findByEmail" -> store.values().stream()
                    .filter(u -> u.getEmail().equalsIgnoreCase((String) args[0]))
                    .findFirst();
                case "save" -> {
                    AdminUser u = (AdminUser) args[0];
                    store.put(u.getId(), u);
                    yield u;
                }
                default -> throw new UnsupportedOperationException(method.getName());
            }
        );

        AdministratorService service = new AdministratorService(repo, new BCryptPasswordEncoder());

        // Mint JWT for regular admin BEFORE disabling
        JwtService jwtService = new JwtService(TEST_SECRET, 900_000L);
        AdminUserDetailsService uds = new AdminUserDetailsService(repo);
        String oldRegularJwt = jwtService.generateToken(uds.loadUserByUsername("admin@webora.dev"));

        // Disable regular admin -> revokes existing JWT (release simulated tx lock at boundary)
        AdministratorResponse disabledRegular;
        try {
            disabledRegular = service.updateStatus(regular.getId(), false, "super1@webora.dev");
        } finally {
            if (dbRowLock.isHeldByCurrentThread()) {
                dbRowLock.unlock();
            }
        }
        assertFalse(disabledRegular.enabled());

        JwtAuthenticationFilter filter = new JwtAuthenticationFilter(jwtService, uds);
        FilterChain noop = (req, res) -> {};

        MockHttpServletRequest reqDisabled = new MockHttpServletRequest("GET", "/api/admin/me");
        reqDisabled.addHeader("Authorization", "Bearer " + oldRegularJwt);
        filter.doFilter(reqDisabled, new MockHttpServletResponse(), noop);
        assertNull(SecurityContextHolder.getContext().getAuthentication());

        // Re-enabling does NOT restore pre-disable JWT because token_version was incremented
        service.updateStatus(regular.getId(), true, "super1@webora.dev");
        MockHttpServletRequest reqReenabled = new MockHttpServletRequest("GET", "/api/admin/me");
        reqReenabled.addHeader("Authorization", "Bearer " + oldRegularJwt);
        filter.doFilter(reqReenabled, new MockHttpServletResponse(), noop);
        assertNull(SecurityContextHolder.getContext().getAuthentication());

        // Simulate two concurrent Super Admins attempting to disable each other simultaneously
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger successes = new AtomicInteger();
        AtomicInteger conflicts = new AtomicInteger();

        Future<?> f1 = pool.submit(() -> {
            start.await();
            try {
                service.updateStatus(super2.getId(), false, "super1@webora.dev");
                successes.incrementAndGet();
            } catch (ResponseStatusException ex) {
                if (ex.getStatusCode() == HttpStatus.CONFLICT) {
                    conflicts.incrementAndGet();
                } else {
                    throw ex;
                }
            } finally {
                if (dbRowLock.isHeldByCurrentThread()) {
                    dbRowLock.unlock();
                }
            }
            return null;
        });

        Future<?> f2 = pool.submit(() -> {
            start.await();
            try {
                service.updateStatus(super1.getId(), false, "super2@webora.dev");
                successes.incrementAndGet();
            } catch (ResponseStatusException ex) {
                if (ex.getStatusCode() == HttpStatus.CONFLICT) {
                    conflicts.incrementAndGet();
                } else {
                    throw ex;
                }
            } finally {
                if (dbRowLock.isHeldByCurrentThread()) {
                    dbRowLock.unlock();
                }
            }
            return null;
        });

        start.countDown();
        f1.get(5, TimeUnit.SECONDS);
        f2.get(5, TimeUnit.SECONDS);
        pool.shutdownNow();

        assertEquals(1, successes.get());
        assertEquals(1, conflicts.get());
        long activeSuperCount = store.values().stream()
            .filter(u -> "SUPER_ADMIN".equals(u.getRole()) && u.isEnabled())
            .count();
        assertEquals(1L, activeSuperCount);

        // Attempting to disable the single remaining active Super Admin is also rejected with 409 Conflict
        AdminUser remainingSuper = store.values().stream()
            .filter(u -> "SUPER_ADMIN".equals(u.getRole()) && u.isEnabled())
            .findFirst().orElseThrow();
        try {
            ResponseStatusException lastSuperEx = assertThrows(ResponseStatusException.class, () ->
                service.updateStatus(remainingSuper.getId(), false, "other-caller@webora.dev")
            );
            assertEquals(HttpStatus.CONFLICT, lastSuperEx.getStatusCode());
        } finally {
            if (dbRowLock.isHeldByCurrentThread()) {
                dbRowLock.unlock();
            }
        }
    }

    @Configuration
    @EnableWebMvc
    @EnableWebSecurity
    @Import({SecurityConfig.class, AuthenticationConfiguration.class, GlobalExceptionHandler.class})
    static class WebSecurityMarker {
        static JwtService jwtServiceBean;
        static AuthController authControllerBean;

        @Bean JwtService jwtService() { return jwtServiceBean; }
        @Bean AdminUserDetailsService adminUserDetailsService() { return new AdminUserDetailsService(null); }
        @Bean JwtAuthenticationFilter jwtAuthenticationFilter(JwtService j, AdminUserDetailsService d) {
            return new JwtAuthenticationFilter(j, d);
        }
        @Bean AuthController authController() { return authControllerBean; }
    }

    private static final class MutableClock extends Clock {
        private Instant current;

        private MutableClock(Instant initial) {
            this.current = initial;
        }

        void advanceMillis(long delta) {
            this.current = this.current.plusMillis(delta);
        }

        @Override
        public ZoneOffset getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return current;
        }
    }
}
