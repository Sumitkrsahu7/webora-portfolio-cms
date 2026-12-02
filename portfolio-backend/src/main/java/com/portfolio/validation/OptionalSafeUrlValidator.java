package com.portfolio.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.net.URI;

/**
 * Validates optional URL fields: allows null/blank, safe relative paths (if enabled),
 * or absolute http:// / https:// URIs with a host, blocking javascript:/data:/vbscript:.
 */
public class OptionalSafeUrlValidator implements ConstraintValidator<OptionalSafeUrl, String> {

    private boolean allowRelative;

    @Override
    public void initialize(OptionalSafeUrl constraintAnnotation) {
        this.allowRelative = constraintAnnotation.allowRelative();
    }

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null || value.isBlank()) {
            return true;
        }

        String trimmed = value.trim();
        for (int i = 0; i < trimmed.length(); i++) {
            char ch = trimmed.charAt(i);
            // Reject backslashes (which browsers can normalize to '/') alongside control/whitespace chars.
            if (ch == '\\' || Character.isISOControl(ch) || Character.isWhitespace(ch)) {
                return false;
            }
        }

        if (trimmed.startsWith("/")) {
            if (!allowRelative || trimmed.startsWith("//")) {
                return false;
            }
            try {
                URI relativeUri = URI.create(trimmed);
                return relativeUri.getScheme() == null
                    && relativeUri.getRawAuthority() == null;
            } catch (IllegalArgumentException ex) {
                return false;
            }
        }

        try {
            URI uri = URI.create(trimmed);
            String scheme = uri.getScheme();
            String host = uri.getHost();
            return scheme != null
                && (scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))
                && host != null
                && !host.isBlank();
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
