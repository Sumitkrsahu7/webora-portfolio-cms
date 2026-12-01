package com.portfolio.content;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.portfolio.config.BrandProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class InquiryNotificationService {

    private static final Logger log = LoggerFactory.getLogger(InquiryNotificationService.class);

    private final BrandProperties brandProperties;
    private final ObjectMapper objectMapper;
    private final boolean enabled;
    private final String webhookUrl;

    public InquiryNotificationService(
        BrandProperties brandProperties,
        ObjectMapper objectMapper,
        @Value("${app.notifications.inquiry.enabled:false}") boolean enabled,
        @Value("${app.notifications.inquiry.webhook-url:}") String webhookUrl
    ) {
        this.brandProperties = brandProperties;
        this.objectMapper = objectMapper;
        this.enabled = enabled;
        this.webhookUrl = webhookUrl == null ? "" : webhookUrl.trim();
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
                .uri(URI.create(webhookUrl))
                .timeout(Duration.ofSeconds(8))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .build();

            HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 400) {
                log.warn("Inquiry webhook returned HTTP {} for ref={}", response.statusCode(), refCode);
            }
        } catch (Exception ex) {
            log.warn("Failed to deliver inquiry notification for ref={}: {}", refCode, ex.getMessage());
        }
    }
}
