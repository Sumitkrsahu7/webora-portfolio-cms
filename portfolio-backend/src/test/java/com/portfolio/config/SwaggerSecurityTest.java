package com.portfolio.config;

import com.portfolio.auth.AdminUserDetailsService;
import com.portfolio.auth.JwtAuthenticationFilter;
import com.portfolio.auth.JwtService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.MockServletContext;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class SwaggerSecurityTest {

    @Configuration
    @EnableWebMvc
    @EnableWebSecurity
    @Import({SecurityConfig.class, AuthenticationConfiguration.class})
    static class TestConfig {
        @Bean
        JwtService jwtService() {
            return new JwtService("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=", 3600000L);
        }

        @Bean
        AdminUserDetailsService adminUserDetailsService() {
            return new AdminUserDetailsService(null);
        }

        @Bean
        JwtAuthenticationFilter jwtAuthenticationFilter(
            JwtService jwtService,
            AdminUserDetailsService adminUserDetailsService
        ) {
            return new JwtAuthenticationFilter(jwtService, adminUserDetailsService);
        }

        @Bean
        TestProbeController testProbeController() {
            return new TestProbeController();
        }
    }

    @RestController
    static class TestProbeController {
        @GetMapping("/api/public/ping")
        String ping() {
            return "ok";
        }
    }

    private AnnotationConfigWebApplicationContext context;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        MockEnvironment env = new MockEnvironment()
            .withProperty("springdoc.swagger-ui.enabled", "false")
            .withProperty("springdoc.api-docs.enabled", "false")
            .withProperty("app.cors.frontend-origin", "http://localhost:5173")
            .withProperty("app.cors.admin-origin", "http://localhost:4200");

        context = new AnnotationConfigWebApplicationContext();
        context.setEnvironment(env);
        context.setServletContext(new MockServletContext());
        context.register(TestConfig.class);
        context.refresh();

        mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply(springSecurity())
            .build();
    }

    @AfterEach
    void tearDown() {
        if (context != null) {
            context.close();
        }
    }

    @Test
    void publicEndpointsRemainAccessibleWhenSwaggerDisabled() throws Exception {
        mockMvc.perform(get("/api/public/ping"))
            .andExpect(status().isOk());
    }

    @Test
    void swaggerAndOpenApiEndpointsAreDeniedWhenSwaggerDisabled() throws Exception {
        for (String path : new String[]{
            "/swagger-ui.html",
            "/swagger-ui/index.html",
            "/v3/api-docs",
            "/v3/api-docs/swagger-config"
        }) {
            mockMvc.perform(get(path))
                .andExpect(status().isUnauthorized());

            mockMvc.perform(get(path).with(user("admin").roles("ADMIN")))
                .andExpect(status().isForbidden());
        }
    }
}
