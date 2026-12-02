package com.portfolio.config;

import com.portfolio.auth.AdminUser;
import com.portfolio.auth.AdminUserRepository;
import com.portfolio.auth.CreateAdministratorRequest;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;

@Configuration
public class AdminBootstrapConfig {

    private static final Logger log =
        LoggerFactory.getLogger(AdminBootstrapConfig.class);

    @Bean
    ApplicationRunner bootstrapAdmin(
        AdminUserRepository adminUserRepository,
        PasswordEncoder passwordEncoder,

        @Value("${app.bootstrap.enabled:false}")
        boolean bootstrapEnabled,

        @Value("${app.bootstrap.email:}")
        String adminEmail,

        @Value("${app.bootstrap.password:}")
        String adminPassword,

        @Value("${app.bootstrap.role:SUPER_ADMIN}")
        String adminRole
    ) {
        return args -> {

            if (!bootstrapEnabled) {
                log.info("Admin bootstrap is disabled.");
                return;
            }

            if (adminUserRepository.count() > 0) {
                log.info("An admin account already exists. Bootstrap skipped.");
                return;
            }

            if (adminEmail == null || adminEmail.isBlank() ||
                adminPassword == null || adminPassword.isBlank()) {

                throw new IllegalStateException(
                    "Bootstrap is enabled, but admin email or password is missing."
                );
            }

            String normalizedRole = adminRole == null
                ? ""
                : adminRole.trim().toUpperCase(Locale.ROOT);
            if (!"SUPER_ADMIN".equals(normalizedRole) && !"ADMIN".equals(normalizedRole)) {
                throw new IllegalStateException(
                    "Bootstrap role must be ADMIN or SUPER_ADMIN."
                );
            }

            String normalizedEmail =
                adminEmail.trim().toLowerCase(Locale.ROOT);

            // Enforce the exact email & password policy used for API administrator creation,
            // plus BCrypt's 72 UTF-8 byte ceiling, without exposing credential values.
            try (ValidatorFactory factory = Validation.buildDefaultValidatorFactory()) {
                Validator validator = factory.getValidator();
                Set<ConstraintViolation<CreateAdministratorRequest>> violations =
                    validator.validate(new CreateAdministratorRequest(normalizedEmail, adminPassword));
                if (!violations.isEmpty()) {
                    throw new IllegalStateException(
                        "Bootstrap admin email or password violates administrator policy (valid email, 12-64 chars)."
                    );
                }
            }

            if (adminPassword.getBytes(StandardCharsets.UTF_8).length > 72) {
                throw new IllegalStateException(
                    "Bootstrap admin password must not exceed 72 UTF-8 bytes."
                );
            }

            if (adminUserRepository.existsByEmail(normalizedEmail)) {
                log.info("Bootstrap admin email already exists. Skipping.");
                return;
            }

            String passwordHash =
                passwordEncoder.encode(adminPassword);

            AdminUser admin =
                new AdminUser(normalizedEmail, passwordHash, normalizedRole);

            adminUserRepository.save(admin);

            log.info("Initial {} account created successfully.", normalizedRole);
        };
    }
}