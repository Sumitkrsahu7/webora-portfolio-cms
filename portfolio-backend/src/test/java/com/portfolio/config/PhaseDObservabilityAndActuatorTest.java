package com.portfolio.config;

import com.portfolio.auth.AdminUserDetailsService;
import com.portfolio.auth.JwtAuthenticationFilter;
import com.portfolio.auth.JwtService;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.slf4j.MDC;
import org.springframework.boot.actuate.autoconfigure.availability.AvailabilityProbesAutoConfiguration;
import org.springframework.boot.actuate.autoconfigure.endpoint.EndpointAutoConfiguration;
import org.springframework.boot.actuate.autoconfigure.endpoint.web.WebEndpointAutoConfiguration;
import org.springframework.boot.actuate.autoconfigure.health.HealthContributorAutoConfiguration;
import org.springframework.boot.actuate.autoconfigure.health.HealthEndpointAutoConfiguration;
import org.springframework.boot.actuate.autoconfigure.web.server.ManagementContextAutoConfiguration;
import org.springframework.boot.actuate.autoconfigure.web.servlet.ServletManagementContextAutoConfiguration;
import org.springframework.boot.actuate.jdbc.DataSourceHealthIndicator;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.autoconfigure.context.ConfigurationPropertiesAutoConfiguration;
import org.springframework.boot.autoconfigure.http.HttpMessageConvertersAutoConfiguration;
import org.springframework.boot.autoconfigure.jackson.JacksonAutoConfiguration;
import org.springframework.boot.autoconfigure.web.servlet.DispatcherServletAutoConfiguration;
import org.springframework.boot.autoconfigure.web.servlet.WebMvcAutoConfiguration;
import org.springframework.boot.availability.ApplicationAvailability;
import org.springframework.boot.availability.ApplicationAvailabilityBean;
import org.springframework.boot.availability.AvailabilityChangeEvent;
import org.springframework.boot.availability.LivenessState;
import org.springframework.boot.availability.ReadinessState;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.core.env.PropertySource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockServletContext;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;
import org.yaml.snakeyaml.Yaml;

import javax.sql.DataSource;
import java.io.InputStream;
import java.io.PrintWriter;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.SQLFeatureNotSupportedException;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;
import java.util.logging.Logger;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Timeout(20)
class PhaseDObservabilityAndActuatorTest {

    @Configuration
    @EnableWebSecurity
    @Import({SecurityConfig.class, AuthenticationConfiguration.class})
    @ImportAutoConfiguration({
        ConfigurationPropertiesAutoConfiguration.class,
        JacksonAutoConfiguration.class,
        HttpMessageConvertersAutoConfiguration.class,
        DispatcherServletAutoConfiguration.class,
        WebMvcAutoConfiguration.class,
        EndpointAutoConfiguration.class,
        WebEndpointAutoConfiguration.class,
        ManagementContextAutoConfiguration.class,
        ServletManagementContextAutoConfiguration.class,
        HealthContributorAutoConfiguration.class,
        HealthEndpointAutoConfiguration.class,
        AvailabilityProbesAutoConfiguration.class
    })
    static class SecurityProbeConfig {
        @Bean
        AtomicBoolean databaseHealthy() {
            return new AtomicBoolean(true);
        }

        @Bean
        ApplicationAvailabilityBean applicationAvailability() {
            return new ApplicationAvailabilityBean();
        }

        @Bean
        DataSource dataSource(AtomicBoolean databaseHealthy) {
            return new DataSource() {
                @Override
                public Connection getConnection() throws SQLException {
                    if (!databaseHealthy.get()) {
                        throw new SQLException("Simulated DB outage at jdbc:sqlserver://secret-host:1433");
                    }
                    return DriverManager.getConnection("jdbc:h2:mem:actuator_probe_db;DB_CLOSE_DELAY=-1", "sa", "");
                }

                @Override
                public Connection getConnection(String username, String password) throws SQLException {
                    return getConnection();
                }

                @Override public PrintWriter getLogWriter() { return null; }
                @Override public void setLogWriter(PrintWriter out) {}
                @Override public void setLoginTimeout(int seconds) {}
                @Override public int getLoginTimeout() { return 0; }
                @Override public Logger getParentLogger() throws SQLFeatureNotSupportedException { throw new SQLFeatureNotSupportedException(); }
                @Override public <T> T unwrap(Class<T> iface) throws SQLException { throw new SQLException("Unsupported"); }
                @Override public boolean isWrapperFor(Class<?> iface) { return false; }
            };
        }

        @Bean
        DataSourceHealthIndicator dbHealthIndicator(DataSource dataSource) {
            return new DataSourceHealthIndicator(dataSource, "SELECT 1");
        }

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
    }

    private AnnotationConfigWebApplicationContext context;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() throws Exception {
        MockEnvironment env = new MockEnvironment()
            .withProperty("JWT_SECRET", "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=")
            .withProperty("DB_URL", "jdbc:h2:mem:actuator_probe_db;DB_CLOSE_DELAY=-1")
            .withProperty("DB_USERNAME", "sa")
            .withProperty("DB_PASSWORD", "")
            .withProperty("springdoc.swagger-ui.enabled", "false")
            .withProperty("springdoc.api-docs.enabled", "false")
            .withProperty("app.cors.frontend-origin", "http://localhost:5173")
            .withProperty("app.cors.admin-origin", "http://localhost:4200");

        for (PropertySource<?> ps : new YamlPropertySourceLoader()
            .load("application", new ClassPathResource("application.yml"))) {
            env.getPropertySources().addLast(ps);
        }

        context = new AnnotationConfigWebApplicationContext();
        context.setEnvironment(env);
        context.setServletContext(new MockServletContext());
        context.register(SecurityProbeConfig.class);
        context.refresh();

        AvailabilityChangeEvent.publish(context, LivenessState.CORRECT);
        AvailabilityChangeEvent.publish(context, ReadinessState.ACCEPTING_TRAFFIC);

        mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply(springSecurity())
            .addFilters(new RequestCorrelationFilter())
            .build();
    }

    @AfterEach
    void tearDown() {
        MDC.clear();
        if (context != null) {
            context.close();
        }
    }

    @Test
    @SuppressWarnings("unchecked")
    void applicationYamlEnforcesMinimalActuatorExposureNoDetailsProbesAndGracefulShutdown() throws Exception {
        try (InputStream in = new ClassPathResource("application.yml").getInputStream()) {
            Map<String, Object> root = new Yaml().load(in);

            Map<String, Object> server = (Map<String, Object>) root.get("server");
            assertEquals("graceful", server.get("shutdown"));

            Map<String, Object> spring = (Map<String, Object>) root.get("spring");
            Map<String, Object> lifecycle = (Map<String, Object>) spring.get("lifecycle");
            assertEquals("20s", lifecycle.get("timeout-per-shutdown-phase"));

            Map<String, Object> management = (Map<String, Object>) root.get("management");
            Map<String, Object> endpoints = (Map<String, Object>) management.get("endpoints");
            Map<String, Object> web = (Map<String, Object>) endpoints.get("web");
            Map<String, Object> exposure = (Map<String, Object>) web.get("exposure");
            assertEquals("health", exposure.get("include"));

            Map<String, Object> endpoint = (Map<String, Object>) management.get("endpoint");
            Map<String, Object> healthEndpoint = (Map<String, Object>) endpoint.get("health");
            assertEquals("never", healthEndpoint.get("show-details"));
            Map<String, Object> probes = (Map<String, Object>) healthEndpoint.get("probes");
            assertEquals(Boolean.TRUE, probes.get("enabled"));

            Map<String, Object> group = (Map<String, Object>) healthEndpoint.get("group");
            assertNotNull(group, "Health probe groups must be explicitly configured");
            Map<String, Object> livenessGroup = (Map<String, Object>) group.get("liveness");
            Map<String, Object> readinessGroup = (Map<String, Object>) group.get("readiness");
            assertEquals("livenessState", livenessGroup.get("include"));
            assertEquals("readinessState,db", readinessGroup.get("include"));
        }
    }

    @Test
    void actuatorHealthAndProbesArePublicWhileSensitiveActuatorEndpointsAreDenied() throws Exception {
        String healthJson = mockMvc.perform(get("/actuator/health").header("X-Request-Id", "probe-123"))
            .andExpect(status().isOk())
            .andExpect(header().string("X-Request-Id", "probe-123"))
            .andExpect(jsonPath("$.status").value("UP"))
            .andReturn()
            .getResponse()
            .getContentAsString();
        assertFalse(healthJson.contains("components"));
        assertFalse(healthJson.contains("details"));

        mockMvc.perform(get("/actuator/health/liveness"))
            .andExpect(status().isOk())
            .andExpect(header().exists("X-Request-Id"))
            .andExpect(jsonPath("$.status").value("UP"))
            .andExpect(jsonPath("$.components").doesNotExist());

        mockMvc.perform(get("/actuator/health/readiness"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"))
            .andExpect(jsonPath("$.components").doesNotExist());

        // DB unavailable -> readiness returns 503 DOWN without leaking JDBC/exception details,
        // while liveness remains 200 UP so orchestrator stops routing traffic without crash-looping.
        AtomicBoolean dbHealthy = context.getBean("databaseHealthy", AtomicBoolean.class);
        dbHealthy.set(false);
        try {
            String downReadiness = mockMvc.perform(get("/actuator/health/readiness"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value("DOWN"))
                .andExpect(jsonPath("$.components").doesNotExist())
                .andReturn()
                .getResponse()
                .getContentAsString();
            assertFalse(downReadiness.contains("secret-host"));
            assertFalse(downReadiness.contains("SQLException"));
            assertFalse(downReadiness.contains("jdbc"));

            mockMvc.perform(get("/actuator/health/liveness"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
        } finally {
            dbHealthy.set(true);
        }

        // Application draining (REFUSING_TRAFFIC) -> readiness returns 503 OUT_OF_SERVICE, liveness stays 200 UP.
        AvailabilityChangeEvent.publish(context, ReadinessState.REFUSING_TRAFFIC);
        try {
            mockMvc.perform(get("/actuator/health/readiness"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value("OUT_OF_SERVICE"))
                .andExpect(jsonPath("$.components").doesNotExist());

            mockMvc.perform(get("/actuator/health/liveness"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
        } finally {
            AvailabilityChangeEvent.publish(context, ReadinessState.ACCEPTING_TRAFFIC);
        }

        mockMvc.perform(get("/actuator/health/readiness"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"));

        for (String sensitive : new String[]{
            "/actuator/env",
            "/actuator/beans",
            "/actuator/configprops",
            "/actuator/mappings",
            "/actuator/heapdump"
        }) {
            mockMvc.perform(get(sensitive))
                .andExpect(status().isUnauthorized());

            mockMvc.perform(get(sensitive).with(user("admin").roles("SUPER_ADMIN")))
                .andExpect(status().isForbidden());
        }
    }

    @Test
    void requestCorrelationFilterSanitizesRequestIdAndCleansMdc() throws Exception {
        RequestCorrelationFilter filter = new RequestCorrelationFilter();
        MockHttpServletRequest badReq = new MockHttpServletRequest("GET", "/api/public/services");
        badReq.addHeader("X-Request-Id", "bad\r\ninjected-header");
        MockHttpServletResponse res = new MockHttpServletResponse();

        AtomicReference<String> observedMdc = new AtomicReference<>();
        FilterChain chain = (req, response) -> observedMdc.set(MDC.get(RequestCorrelationFilter.MDC_KEY));

        filter.doFilter(badReq, res, chain);

        assertNotNull(observedMdc.get());
        assertNotEquals("bad\r\ninjected-header", observedMdc.get());
        assertEquals(observedMdc.get(), res.getHeader(RequestCorrelationFilter.REQUEST_ID_HEADER));
        assertNull(MDC.get(RequestCorrelationFilter.MDC_KEY), "MDC must always be cleared after request");
    }

    @Test
    void asyncConfigUsesBoundedPoolAndPropagatesMdcSafely() throws Exception {
        AsyncConfig config = new AsyncConfig();
        ThreadPoolTaskExecutor executor = config.taskExecutor();
        try {
            assertEquals(2, executor.getCorePoolSize());
            assertEquals(4, executor.getMaxPoolSize());
            assertEquals(50, executor.getQueueCapacity());

            MDC.put(RequestCorrelationFilter.MDC_KEY, "corr-async-42");
            CountDownLatch done = new CountDownLatch(1);
            AtomicReference<String> asyncMdc = new AtomicReference<>();

            executor.execute(() -> {
                asyncMdc.set(MDC.get(RequestCorrelationFilter.MDC_KEY));
                done.countDown();
            });

            assertTrue(done.await(5, TimeUnit.SECONDS));
            assertEquals("corr-async-42", asyncMdc.get());
        } finally {
            MDC.clear();
            executor.shutdown();
        }
    }
}
