package com.portfolio.config;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

import java.util.Locale;

/**
 * Enforces fail-safe deployment security invariants at startup so production deployments
 * cannot silently inherit local ephemeral uploads or unverified SQL Server TLS settings.
 */
@Component
public class DeploymentSecurityValidator {

    private final Environment environment;
    private final String datasourceUrl;
    private final String uploadProvider;

    public DeploymentSecurityValidator(
        Environment environment,
        @Value("${spring.datasource.url:}") String datasourceUrl,
        @Value("${app.upload.provider:}") String uploadProvider
    ) {
        this.environment = environment;
        this.datasourceUrl = datasourceUrl == null ? "" : datasourceUrl;
        this.uploadProvider = uploadProvider == null ? "" : uploadProvider;
    }

    @PostConstruct
    void validateOnStartup() {
        validateConfiguration();
    }

    public void validateConfiguration() {
        boolean localOrTestProfile = environment.acceptsProfiles(Profiles.of("local", "dev", "test"));
        boolean explicitProdProfile = environment.acceptsProfiles(Profiles.of("prod", "production"));
        boolean runningOnRender = "true".equalsIgnoreCase(environment.getProperty("RENDER"));
        boolean remoteDatabaseTarget = !datasourceUrl.isBlank() && !isLocalhostJdbcUrl(datasourceUrl);

        boolean productionContext = explicitProdProfile
            || runningOnRender
            || (!localOrTestProfile && remoteDatabaseTarget);

        if (!productionContext) {
            return;
        }

        String normalizedProvider = uploadProvider.trim().toLowerCase(Locale.ROOT);
        if (!"cloudinary".equals(normalizedProvider)) {
            throw new IllegalStateException(
                "Production deployments must set APP_UPLOAD_PROVIDER=cloudinary; local ephemeral storage is disabled."
            );
        }

        validateProductionSqlServerTls(datasourceUrl);
    }

    static void validateProductionSqlServerTls(String jdbcUrl) {
        if (jdbcUrl == null || jdbcUrl.isBlank()) {
            throw new IllegalStateException(
                "SPRING_DATASOURCE_URL must be explicitly configured in production."
            );
        }

        if (!jdbcUrl.toLowerCase(Locale.ROOT).startsWith("jdbc:sqlserver:")) {
            return;
        }

        String encryptValue = extractJdbcProperty(jdbcUrl, "encrypt");
        String trustServerCertValue = extractJdbcProperty(jdbcUrl, "trustservercertificate");

        if (!"true".equalsIgnoreCase(encryptValue)) {
            throw new IllegalStateException(
                "Production SQL Server SPRING_DATASOURCE_URL must include encrypt=true."
            );
        }

        if ("true".equalsIgnoreCase(trustServerCertValue) || !"false".equalsIgnoreCase(trustServerCertValue)) {
            throw new IllegalStateException(
                "Production SQL Server SPRING_DATASOURCE_URL must explicitly set trustServerCertificate=false for TLS certificate verification."
            );
        }
    }

    static boolean isLocalhostJdbcUrl(String jdbcUrl) {
        if (jdbcUrl == null || jdbcUrl.isBlank()) {
            return false;
        }
        String lower = jdbcUrl.toLowerCase(Locale.ROOT);
        int schemeIdx = lower.indexOf("://");
        if (schemeIdx < 0) {
            return false;
        }
        String afterScheme = lower.substring(schemeIdx + 3);
        int endHost = afterScheme.length();
        for (char delimiter : new char[]{';', ':', '/', '?'}) {
            int idx = afterScheme.indexOf(delimiter);
            if (idx >= 0 && idx < endHost) {
                endHost = idx;
            }
        }
        String host = afterScheme.substring(0, endHost).trim();
        return "localhost".equals(host) || "127.0.0.1".equals(host) || "::1".equals(host) || "[::1]".equals(host);
    }

    private static String extractJdbcProperty(String jdbcUrl, String propertyName) {
        String[] segments = jdbcUrl.split(";");
        for (int i = 1; i < segments.length; i++) {
            String segment = segments[i].trim();
            int eq = segment.indexOf('=');
            if (eq > 0) {
                String key = segment.substring(0, eq).trim().toLowerCase(Locale.ROOT);
                if (key.equals(propertyName)) {
                    return segment.substring(eq + 1).trim();
                }
            }
        }
        return null;
    }
}
