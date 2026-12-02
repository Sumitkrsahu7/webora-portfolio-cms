package com.portfolio.integration;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Real SQL Server & Flyway V1-V19 migration integration test.
 * Requires explicit disposable test database credentials via TEST_MSSQL_URL, TEST_MSSQL_USER,
 * and TEST_MSSQL_PASSWORD; never executes against MonsterASP production or when DB is offline.
 */
class SqlServerFlywayIntegrationTest {

    private static final Set<String> SYSTEM_DATABASES = Set.of("master", "model", "msdb", "tempdb");
    private static final Pattern DATABASE_NAME_PATTERN = Pattern.compile("(?i)(?:^|;)\\s*databaseName\\s*=\\s*([^;\\s]+)");

    @Test
    void safetyGuardRejectsProductionMonsterAspAndNonDisposableDatabaseUrls() {
        assertThrows(IllegalStateException.class, () ->
            assertSafeDisposableTestDatabase(
                "jdbc:sqlserver://db12345.monsterasp.net:1433;databaseName=db12345;encrypt=true;trustServerCertificate=false",
                "",
                false
            ));
        assertThrows(IllegalStateException.class, () ->
            assertSafeDisposableTestDatabase(
                "jdbc:sqlserver://localhost:1433;databaseName=master;encrypt=true;trustServerCertificate=true",
                "",
                false
            ));
        assertThrows(IllegalStateException.class, () ->
            assertSafeDisposableTestDatabase(
                "jdbc:sqlserver://prod.internal:1433;databaseName=portfolio_test",
                "jdbc:sqlserver://prod.internal:1433;databaseName=portfolio_test",
                true
            ));
        assertThrows(IllegalStateException.class, () ->
            assertSafeDisposableTestDatabase(
                "jdbc:sqlserver://remote-sql:1433;databaseName=portfolio_test",
                "",
                false
            ));
        assertDoesNotThrow(() ->
            assertSafeDisposableTestDatabase(
                "jdbc:sqlserver://localhost:1433;databaseName=portfolio_test;encrypt=true;trustServerCertificate=true",
                "",
                false
            ));
    }

    @Test
    @EnabledIfEnvironmentVariable(named = "TEST_MSSQL_URL", matches = ".+")
    void flywayMigrationsV1ThroughV17ExecuteCleanlyOnDisposableSqlServer() throws Exception {
        String url = System.getenv("TEST_MSSQL_URL");
        String user = System.getenv("TEST_MSSQL_USER");
        String pass = System.getenv("TEST_MSSQL_PASSWORD");
        boolean disposableRemoteConfirmed = "true".equalsIgnoreCase(System.getenv("TEST_MSSQL_DISPOSABLE"));

        assertSafeDisposableTestDatabase(url, System.getenv("SPRING_DATASOURCE_URL"), disposableRemoteConfirmed);

        DriverManagerDataSource dataSource = new DriverManagerDataSource();
        dataSource.setDriverClassName("com.microsoft.sqlserver.jdbc.SQLServerDriver");
        dataSource.setUrl(url);
        dataSource.setUsername(user);
        dataSource.setPassword(pass);

        Flyway flyway = Flyway.configure()
            .dataSource(dataSource)
            .locations("classpath:db/migration")
            .validateOnMigrate(true)
            .cleanDisabled(true)
            .load();

        flyway.migrate();

        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                 "SELECT COUNT(*) FROM flyway_schema_history WHERE success = 1")) {
            ResultSet rs = ps.executeQuery();
            assertTrue(rs.next());
            assertTrue(rs.getInt(1) >= 19, "Expected V1-V19 Flyway migrations to be applied");
        }

        try (Connection conn = dataSource.getConnection();
             PreparedStatement idx = conn.prepareStatement(
                 "SELECT COUNT(*) FROM sys.indexes WHERE name IN "
                     + "('IX_inquiries_created_at','IX_inquiries_type_status_created','IX_projects_created_at',"
                     + "'IX_projects_featured_created','IX_pricing_packages_published_order','IX_process_steps_published_step',"
                     + "'IX_service_policies_published_order','IX_faqs_published_order')")) {
            ResultSet rs = idx.executeQuery();
            assertTrue(rs.next());
            assertEquals(8, rs.getInt(1), "Expected all V18 performance indexes");
        }

        try (Connection conn = dataSource.getConnection();
             PreparedStatement ver = conn.prepareStatement(
                 "SELECT COUNT(*) FROM sys.columns WHERE name = 'version' AND object_id IN ("
                     + "OBJECT_ID('dbo.projects'), OBJECT_ID('dbo.site_profile'), OBJECT_ID('dbo.services'),"
                     + "OBJECT_ID('dbo.pricing_packages'), OBJECT_ID('dbo.service_policies'), OBJECT_ID('dbo.team_members'),"
                     + "OBJECT_ID('dbo.testimonials'), OBJECT_ID('dbo.experiences'), OBJECT_ID('dbo.faqs'),"
                     + "OBJECT_ID('dbo.process_steps'), OBJECT_ID('dbo.skills'), OBJECT_ID('dbo.inquiries'))")) {
            ResultSet rs = ver.executeQuery();
            assertTrue(rs.next());
            assertEquals(12, rs.getInt(1), "Expected all V19 optimistic locking version columns");
        }
    }

    static void assertSafeDisposableTestDatabase(String url, String prodUrl, boolean disposableRemoteConfirmed) {
        if (url == null || url.isBlank()) {
            throw new IllegalStateException("TEST_MSSQL_URL must not be blank.");
        }
        String lower = url.toLowerCase(Locale.ROOT);
        if (!lower.startsWith("jdbc:sqlserver:")) {
            throw new IllegalStateException("TEST_MSSQL_URL must target SQL Server (jdbc:sqlserver:).");
        }
        if (lower.contains("monsterasp")) {
            throw new IllegalStateException("Refusing to run Flyway test against a MonsterASP database URL.");
        }
        if (prodUrl != null && !prodUrl.isBlank() && url.trim().equalsIgnoreCase(prodUrl.trim())) {
            throw new IllegalStateException("Refusing to run Flyway test when TEST_MSSQL_URL matches SPRING_DATASOURCE_URL.");
        }
        Matcher dbMatcher = DATABASE_NAME_PATTERN.matcher(url);
        if (dbMatcher.find()) {
            String dbName = dbMatcher.group(1).toLowerCase(Locale.ROOT);
            if (SYSTEM_DATABASES.contains(dbName)) {
                throw new IllegalStateException("Refusing to run Flyway test against SQL Server system database: " + dbName);
            }
        }
        boolean localHost = lower.contains("://localhost") || lower.contains("://127.0.0.1") || lower.contains("://[::1]");
        if (!localHost && !disposableRemoteConfirmed) {
            throw new IllegalStateException(
                "Refusing remote TEST_MSSQL_URL unless host is localhost or TEST_MSSQL_DISPOSABLE=true is set explicitly."
            );
        }
    }
}
