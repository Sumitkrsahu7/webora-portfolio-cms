package com.portfolio.content;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.portfolio.config.BrandProperties;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

@Service
public class InquiryNotificationService {

    private static final Logger log = LoggerFactory.getLogger(InquiryNotificationService.class);
    private static final Duration DEFAULT_CONNECT_TIMEOUT = Duration.ofSeconds(5);
    private static final Duration DEFAULT_REQUEST_TIMEOUT = Duration.ofSeconds(8);

    private final BrandProperties brandProperties;
    private final ObjectMapper objectMapper;
    private final boolean enabled;
    private final String webhookUrl;
    private final Duration requestTimeout;
    private final boolean ownsHttpClient;
    private volatile HttpClient httpClient;

    @Autowired
    public InquiryNotificationService(
        BrandProperties brandProperties,
        ObjectMapper objectMapper,
        @Value("${app.notifications.inquiry.enabled:false}") boolean enabled,
        @Value("${app.notifications.inquiry.webhook-url:}") String webhookUrl
    ) {
        this(
            brandProperties,
            objectMapper,
            enabled,
            webhookUrl,
            null,
            DEFAULT_REQUEST_TIMEOUT,
            true
        );
    }

    public InquiryNotificationService(
        BrandProperties brandProperties,
        ObjectMapper objectMapper,
        boolean enabled,
        String webhookUrl,
        HttpClient httpClient,
        Duration requestTimeout
    ) {
        this(brandProperties, objectMapper, enabled, webhookUrl, httpClient, requestTimeout, false);
    }

    private InquiryNotificationService(
        BrandProperties brandProperties,
        ObjectMapper objectMapper,
        boolean enabled,
        String webhookUrl,
        HttpClient httpClient,
        Duration requestTimeout,
        boolean ownsHttpClient
    ) {
        this.brandProperties = brandProperties;
        this.objectMapper = objectMapper;
        this.enabled = enabled;
        this.webhookUrl = webhookUrl == null ? "" : webhookUrl.trim();
        this.httpClient = httpClient;
        this.requestTimeout = requestTimeout != null ? requestTimeout : DEFAULT_REQUEST_TIMEOUT;
        this.ownsHttpClient = ownsHttpClient;
    }

    @PreDestroy
    void shutdownHttpClient() {
        HttpClient client = this.httpClient;
        if (ownsHttpClient && client != null) {
            client.close();
        }
    }

    private HttpClient resolveHttpClient() {
        HttpClient existing = this.httpClient;
        if (existing != null) {
            return existing;
        }
        synchronized (this) {
            if (this.httpClient == null) {
                this.httpClient = HttpClient.newBuilder()
                    .connectTimeout(DEFAULT_CONNECT_TIMEOUT)
                    .build();
            }
            return this.httpClient;
        }
    }

    /**
     * Fail-safe asynchronous notification when a new client inquiry or quote is saved.
     * Never throws or rolls back the persisted inquiry.
     */
    @Async
    public void notifyNewInquiry(Inquiry inquiry) {
        if (inquiry == null) {
            return;
        }

        String refCode = inquiry.getId() != null
            ? inquiry.getId().toString().substring(0, 8).toUpperCase()
            : "N/A";

        log.info(
            "[{}] New {} inquiry received (ref={}): package={}, category={}",
            brandProperties.getName(),
            inquiry.getInquiryType(),
            refCode,
            inquiry.getSelectedPackage() != null ? inquiry.getSelectedPackage() : "-",
            inquiry.getProjectCategory() != null ? inquiry.getProjectCategory() : "-"
        );

        if (!enabled || webhookUrl.isBlank()) {
            return;
        }

        URI targetUri;
        try {
            targetUri = URI.create(webhookUrl);
            String scheme = targetUri.getScheme() == null ? "" : targetUri.getScheme().toLowerCase(Locale.ROOT);
            if (!"https".equals(scheme)) {
                log.warn("Inquiry notification webhook must use HTTPS for ref={}", refCode);
                return;
            }
            if (isBlockedWebhookHost(targetUri.getHost())) {
                log.warn("Inquiry notification webhook host is restricted for ref={}", refCode);
                return;
            }
        } catch (IllegalArgumentException ex) {
            log.warn("Inquiry notification webhook URL configuration is invalid for ref={}", refCode);
            return;
        }

        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("brand", brandProperties.getName());
            payload.put("reference", refCode);
            payload.put("inquiryId", inquiry.getId() != null ? inquiry.getId().toString() : null);
            payload.put("inquiryType", inquiry.getInquiryType());
            payload.put("name", inquiry.getName());
            payload.put("email", inquiry.getEmail());
            payload.put("companyName", inquiry.getCompanyName());
            payload.put("selectedPackage", inquiry.getSelectedPackage());
            payload.put("projectCategory", inquiry.getProjectCategory());
            payload.put("budgetRange", inquiry.getBudgetRange());
            payload.put("targetTimeline", inquiry.getTargetTimeline());
            payload.put("subject", inquiry.getSubject());
            payload.put("createdAt", inquiry.getCreatedAt() != null ? inquiry.getCreatedAt().toString() : null);

            String json = objectMapper.writeValueAsString(payload);
            HttpRequest request = HttpRequest.newBuilder()
                .uri(targetUri)
                .timeout(requestTimeout)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .build();

            HttpResponse<String> response = resolveHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 400) {
                log.warn("Inquiry webhook returned HTTP {} for ref={}", response.statusCode(), refCode);
            }
        } catch (HttpTimeoutException ex) {
            log.warn("Inquiry webhook timed out for ref={}", refCode);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.warn("Inquiry webhook delivery interrupted for ref={}", refCode);
        } catch (Exception ex) {
            // Log exception type only so webhook URL query tokens or credentials are never exposed.
            log.warn("Failed to deliver inquiry notification for ref={} ({})", refCode, ex.getClass().getSimpleName());
        }
    }

    private static boolean isBlockedWebhookHost(String host) {
        if (host == null || host.isBlank()) {
            return true;
        }
        String normalized = host.trim().toLowerCase(Locale.ROOT);
        if ("localhost".equals(normalized)
            || normalized.endsWith(".local")
            || normalized.endsWith(".internal")
            || "0.0.0.0".equals(normalized)
            || "::1".equals(normalized)
            || "[::1]".equals(normalized)
            || normalized.startsWith("127.")
            || normalized.startsWith("10.")
            || normalized.startsWith("169.254.")
            || normalized.startsWith("192.168.")) {
            return true;
        }
        try {
            for (InetAddress address : InetAddress.getAllByName(normalized)) {
                if (address.isAnyLocalAddress()
                    || address.isLoopbackAddress()
                    || address.isLinkLocalAddress()
                    || address.isSiteLocalAddress()
                    || address.isMulticastAddress()) {
                    return true;
                }
            }
        } catch (UnknownHostException ignored) {
            // Allow unresolvable external hostnames in offline unit-test stubs; real sends will fail safely.
        }
        return false;
    }
}
