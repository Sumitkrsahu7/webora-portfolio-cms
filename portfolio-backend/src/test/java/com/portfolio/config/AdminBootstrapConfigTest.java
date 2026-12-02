package com.portfolio.config;

import com.portfolio.auth.AdminUser;
import com.portfolio.auth.AdminUserDetailsService;
import com.portfolio.auth.AdminUserRepository;
import com.portfolio.auth.AdministratorController;
import com.portfolio.auth.AdministratorService;
import com.portfolio.auth.JwtAuthenticationFilter;
import com.portfolio.auth.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.MockServletContext;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

import java.lang.reflect.Proxy;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminBootstrapConfigTest {

    private static final String TEST_SECRET = Base64.getEncoder()
        .encodeToString("0123456789abcdef0123456789abcdef".getBytes(StandardCharsets.UTF_8));

    private final AdminBootstrapConfig config = new AdminBootstrapConfig();
    private final PasswordEncoder encoder = new BCryptPasswordEncoder();

    private AdminUserRepository inMemoryRepo(Map<UUID, AdminUser> store) {
        return (AdminUserRepository) Proxy.newProxyInstance(
            AdminUserRepository.class.getClassLoader(),
            new Class<?>[]{AdminUserRepository.class},
            (proxy, method, args) -> switch (method.getName()) {
                case "count" -> (long) store.size();
                case "findAll" -> new ArrayList<>(store.values());
                case "existsByEmail" -> store.values().stream()
                    .anyMatch(u -> u.getEmail().equalsIgnoreCase((String) args[0]));
                case "findByEmail" -> store.values().stream()
                    .filter(u -> u.getEmail().equalsIgnoreCase((String) args[0]))
                    .findFirst();
                case "save" -> {
                    AdminUser user = (AdminUser) args[0];
                    store.put(user.getId(), user);
                    yield user;
                }
                default -> throw new UnsupportedOperationException(method.getName());
            }
        );
    }

    @Test
    void freshDatabaseCreatesSingleSuperAdminAndIsIdempotent() throws Exception {
        Map<UUID, AdminUser> store = new ConcurrentHashMap<>();
        AdminUserRepository repo = inMemoryRepo(store);

        ApplicationRunner runner = config.bootstrapAdmin(
            repo,
            encoder,
            true,
            "  Owner@Webora.Dev ",
            "StrongPass#2026!",
            "SUPER_ADMIN"
        );
        runner.run(new DefaultApplicationArguments());

        assertEquals(1, store.size());
        AdminUser created = store.values().iterator().next();
        assertEquals("owner@webora.dev", created.getEmail());
        assertEquals("SUPER_ADMIN", created.getRole());
        assertTrue(encoder.matches("StrongPass#2026!", created.getPasswordHash()));

        // Second run with different password/role must not duplicate or overwrite existing account
        ApplicationRunner secondRun = config.bootstrapAdmin(
            repo,
            encoder,
            true,
            "other@webora.dev",
            "DifferentPass#2026!",
            "ADMIN"
        );
        secondRun.run(new DefaultApplicationArguments());

        assertEquals(1, store.size());
        AdminUser unchanged = store.values().iterator().next();
        assertEquals("owner@webora.dev", unchanged.getEmail());
        assertEquals("SUPER_ADMIN", unchanged.getRole());
        assertTrue(encoder.matches("StrongPass#2026!", unchanged.getPasswordHash()));
    }

    @Test
    void rejectsInvalidCredentialsAndPasswordsExceeding72Utf8BytesWithoutLeakingSecret() {
        Map<UUID, AdminUser> store = new ConcurrentHashMap<>();
        AdminUserRepository repo = inMemoryRepo(store);

        // Short password (<12 chars)
        assertThrows(IllegalStateException.class, () ->
            config.bootstrapAdmin(repo, encoder, true, "admin@webora.dev", "short123", "SUPER_ADMIN")
                .run(new DefaultApplicationArguments())
        );

        // Multi-byte UTF-8 password: 30 chars (< 64 char limit) but 90 UTF-8 bytes (> 72 byte BCrypt limit)
        String multiByteSecret = "あ".repeat(30);
        assertEquals(30, multiByteSecret.length());
        assertEquals(90, multiByteSecret.getBytes(StandardCharsets.UTF_8).length);

        IllegalStateException utf8Ex = assertThrows(IllegalStateException.class, () ->
            config.bootstrapAdmin(repo, encoder, true, "admin@webora.dev", multiByteSecret, "SUPER_ADMIN")
                .run(new DefaultApplicationArguments())
        );
        assertFalse(utf8Ex.getMessage().contains(multiByteSecret));

        // Invalid role
        assertThrows(IllegalStateException.class, () ->
            config.bootstrapAdmin(repo, encoder, true, "admin@webora.dev", "ValidPassword#2026!", "MODERATOR")
                .run(new DefaultApplicationArguments())
        );

        assertEquals(0, store.size());
    }

    @Test
    void bootstrappedSuperAdminCanAccessAdministratorManagementWhileRegularAdminReceives403() throws Exception {
        Map<UUID, AdminUser> store = new ConcurrentHashMap<>();
        AdminUserRepository repo = inMemoryRepo(store);

        config.bootstrapAdmin(
            repo, encoder, true, "super@webora.dev", "ValidSuperPass#2026", "SUPER_ADMIN"
        ).run(new DefaultApplicationArguments());

        AdminUser regularAdmin = new AdminUser("editor@webora.dev", encoder.encode("ValidEditorPass#2026"), "ADMIN");
        store.put(regularAdmin.getId(), regularAdmin);

        JwtService jwtService = new JwtService(TEST_SECRET, 900_000L);
        AdminUserDetailsService detailsService = new AdminUserDetailsService(repo);
        UserDetails superDetails = detailsService.loadUserByUsername("super@webora.dev");
        UserDetails editorDetails = detailsService.loadUserByUsername("editor@webora.dev");

        String superToken = jwtService.generateToken(superDetails);
        String editorToken = jwtService.generateToken(editorDetails);

        TestWebConfig.jwtServiceBean = jwtService;
        TestWebConfig.detailsServiceBean = detailsService;
        TestWebConfig.adminRepoBean = repo;
        TestWebConfig.passwordEncoderBean = encoder;

        try (AnnotationConfigWebApplicationContext context = new AnnotationConfigWebApplicationContext()) {
            context.setEnvironment(new MockEnvironment()
                .withProperty("springdoc.swagger-ui.enabled", "false")
                .withProperty("app.cors.frontend-origin", "http://localhost:5173")
                .withProperty("app.cors.admin-origin", "http://localhost:4200"));
            context.setServletContext(new MockServletContext());
            context.register(TestWebConfig.class);
            context.refresh();

            MockMvc mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();

            mockMvc.perform(get("/api/admin/administrators"))
                .andExpect(status().isUnauthorized());

            mockMvc.perform(get("/api/admin/administrators")
                    .header("Authorization", "Bearer " + editorToken))
                .andExpect(status().isForbidden());

            mockMvc.perform(get("/api/admin/administrators")
                    .header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        }
    }

    @Configuration
    @EnableWebMvc
    @EnableWebSecurity
    @Import({SecurityConfig.class, AuthenticationConfiguration.class})
    static class TestWebConfig {
        static JwtService jwtServiceBean;
        static AdminUserDetailsService detailsServiceBean;
        static AdminUserRepository adminRepoBean;
        static PasswordEncoder passwordEncoderBean;

        @Bean JwtService jwtService() { return jwtServiceBean; }
        @Bean AdminUserDetailsService adminUserDetailsService() { return detailsServiceBean; }
        @Bean JwtAuthenticationFilter jwtAuthenticationFilter(JwtService j, AdminUserDetailsService d) {
            return new JwtAuthenticationFilter(j, d);
        }
        @Bean AdministratorService administratorService() {
            return new AdministratorService(adminRepoBean, passwordEncoderBean);
        }
        @Bean AdministratorController administratorController(AdministratorService svc) {
            return new AdministratorController(svc);
        }
    }
}
