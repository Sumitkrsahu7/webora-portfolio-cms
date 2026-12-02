package com.portfolio.storage;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import com.cloudinary.Cloudinary;
import com.cloudinary.Uploader;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.portfolio.config.BrandProperties;
import com.portfolio.content.Inquiry;
import com.portfolio.content.InquiryController;
import com.portfolio.content.InquiryNotificationService;
import com.portfolio.content.InquiryRepository;
import com.portfolio.content.InquiryRequest;
import com.portfolio.content.PublicInquiryAckResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLSession;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.lang.reflect.Proxy;
import java.net.Authenticator;
import java.net.ConnectException;
import java.net.CookieHandler;
import java.net.ProxySelector;
import java.net.SocketTimeoutException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpHeaders;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

class PhaseBWebhookAndStorageTest {

    private static final byte[] MINIMAL_PNG = new byte[]{
        (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D
    };

    private BrandProperties brand() {
        BrandProperties props = new BrandProperties();
        props.setName("WEBORA");
        return props;
    }

    private Inquiry sampleInquiry() {
        InquiryRequest req = new InquiryRequest("Asha Rao", "asha@example.com", "Project", "Need website");
        return Inquiry.create(UUID.randomUUID(), req);
    }

    @Test
    void webhookReusesSingleHttpClientHandlesErrorsTimeoutsAndRedactsWebhookUrlSecrets() {
        AtomicInteger sendCalls = new AtomicInteger();
        Queue<Object> outcomes = new ArrayDeque<>(List.of(
            200,
            503,
            new ConnectException("Connection refused to hook.secret/path?token=TOP_SECRET_WEBHOOK_TOKEN"),
            new HttpTimeoutException("request timed out")
        ));

        HttpClient stubClient = new StubHttpClient(() -> {
            sendCalls.incrementAndGet();
            Object next = outcomes.poll();
            if (next instanceof IOException ioEx) {
                throw ioEx;
            }
            return (Integer) next;
        });

        String secretWebhook = "https://hooks.example.com/notify?token=TOP_SECRET_WEBHOOK_TOKEN";

        Logger notifLogger = (Logger) LoggerFactory.getLogger(InquiryNotificationService.class);
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.start();
        notifLogger.addAppender(appender);

        try {
            InquiryNotificationService service = new InquiryNotificationService(
                brand(),
                new ObjectMapper().findAndRegisterModules(),
                true,
                secretWebhook,
                stubClient,
                Duration.ofSeconds(8)
            );

            assertDoesNotThrow(() -> service.notifyNewInquiry(sampleInquiry()));
            assertDoesNotThrow(() -> service.notifyNewInquiry(sampleInquiry()));
            assertDoesNotThrow(() -> service.notifyNewInquiry(sampleInquiry()));
            assertDoesNotThrow(() -> service.notifyNewInquiry(sampleInquiry()));

            assertEquals(4, sendCalls.get());

            for (ILoggingEvent event : appender.list) {
                assertFalse(event.getFormattedMessage().contains("TOP_SECRET_WEBHOOK_TOKEN"),
                    "Webhook secret token leaked into logs: " + event.getFormattedMessage());
            }

            // Disabled / missing webhook performs zero sends
            InquiryNotificationService disabled = new InquiryNotificationService(
                brand(), new ObjectMapper().findAndRegisterModules(), false, "", stubClient, Duration.ofSeconds(5)
            );
            disabled.notifyNewInquiry(sampleInquiry());
            assertEquals(4, sendCalls.get());
        } finally {
            notifLogger.detachAppender(appender);
        }
    }

    @Test
    void inquiryCreationStillPersistsAndReturns201WhenWebhookDeliveryFails() {
        AtomicInteger savedCount = new AtomicInteger();
        InquiryRepository repo = (InquiryRepository) Proxy.newProxyInstance(
            InquiryRepository.class.getClassLoader(),
            new Class<?>[]{InquiryRepository.class},
            (proxy, method, args) -> {
                if ("save".equals(method.getName())) {
                    savedCount.incrementAndGet();
                    return args[0];
                }
                throw new UnsupportedOperationException(method.getName());
            }
        );

        HttpClient failingClient = new StubHttpClient(() -> {
            throw new IOException("network outage");
        });

        InquiryNotificationService notif = new InquiryNotificationService(
            brand(), new ObjectMapper().findAndRegisterModules(), true, "https://hooks.example.com/lead",
            failingClient, Duration.ofSeconds(2)
        );
        InquiryController controller = new InquiryController(repo, notif);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("198.51.100.12");

        PublicInquiryAckResponse ack = controller.create(
            new InquiryRequest("Client", "client@example.com", "Scope", "Need CMS"),
            request
        );
        assertEquals(1, savedCount.get());
        assertEquals("GENERAL", ack.inquiryType());
    }

    @Test
    void cloudinaryConfiguresSupportedTimeoutValidatesFilesAndHandlesFailuresWithoutSecretLogs(@TempDir Path tempDir) throws Exception {
        // Real Cloudinary instance verifies sdk configuration maps timeout in seconds cleanly
        ImageStorageService realConfigService = new ImageStorageService(
            tempDir.toString(), "cloudinary", "webora-cloud", "key-123", "SUPER_SECRET_CLOUD_KEY", 12, null
        );
        var cloudField = ImageStorageService.class.getDeclaredField("cloudinary");
        cloudField.setAccessible(true);
        Cloudinary realConfigured = (Cloudinary) cloudField.get(realConfigService);
        assertNotNull(realConfigured);
        assertEquals(12, realConfigured.config.timeout);

        Queue<UploadAction> actions = new ArrayDeque<>();
        Uploader stubUploader = new Uploader(realConfigured, new com.cloudinary.http5.UploaderStrategy()) {
            @Override
            public Map upload(Object file, Map options) throws IOException {
                return actions.remove().run();
            }
        };
        Cloudinary stubCloudinary = new Cloudinary(realConfigured.config) {
            @Override
            public Uploader uploader() {
                return stubUploader;
            }
        };

        Logger storageLogger = (Logger) LoggerFactory.getLogger(ImageStorageService.class);
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.start();
        storageLogger.addAppender(appender);

        try {
            ImageStorageService cloudService = new ImageStorageService(
                tempDir.toString(), "cloudinary", "webora-cloud", "key-123", "SUPER_SECRET_CLOUD_KEY", 10, stubCloudinary
            );

            MockMultipartFile validPng = new MockMultipartFile("file", "photo.png", "image/png", MINIMAL_PNG);

            // Success upload
            actions.add(() -> Map.of("secure_url", "https://res.cloudinary.com/webora-cloud/image/upload/v1/webora_abc.png"));
            ImageStorageService.StoredImage stored = cloudService.store(validPng);
            assertTrue(stored.filename().startsWith("webora_"));
            assertTrue(stored.url().startsWith("https://res.cloudinary.com/webora-cloud/"));

            // Timeout failure -> 504 Gateway Timeout + logged
            actions.add(() -> { throw new SocketTimeoutException("Read timed out"); });
            ResponseStatusException timeoutEx = assertThrows(ResponseStatusException.class, () -> cloudService.store(validPng));
            assertEquals(HttpStatus.GATEWAY_TIMEOUT, timeoutEx.getStatusCode());

            // Connection / provider failure -> 502 Bad Gateway + logged with cause
            actions.add(() -> { throw new IOException("Connection reset"); });
            ResponseStatusException outageEx = assertThrows(ResponseStatusException.class, () -> cloudService.store(validPng));
            assertEquals(HttpStatus.BAD_GATEWAY, outageEx.getStatusCode());

            // Incomplete provider response -> 502 Bad Gateway
            actions.add(Map::of);
            ResponseStatusException incompleteEx = assertThrows(ResponseStatusException.class, () -> cloudService.store(validPng));
            assertEquals(HttpStatus.BAD_GATEWAY, incompleteEx.getStatusCode());

            // Invalid magic bytes (fake SVG) -> 400 Bad Request (never hits Cloudinary uploader)
            MockMultipartFile fakeSvg = new MockMultipartFile("file", "evil.png", "image/png", "<svg onload=alert(1)>".getBytes());
            ResponseStatusException badMagicEx = assertThrows(ResponseStatusException.class, () -> cloudService.store(fakeSvg));
            assertEquals(HttpStatus.BAD_REQUEST, badMagicEx.getStatusCode());

            // Empty file -> 400
            MockMultipartFile empty = new MockMultipartFile("file", "empty.png", "image/png", new byte[0]);
            assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class, () -> cloudService.store(empty)).getStatusCode());

            // Oversized (> 5 MB) -> 400
            MockMultipartFile oversized = new MockMultipartFile("file", "huge.png", "image/png", MINIMAL_PNG) {
                @Override public boolean isEmpty() { return false; }
                @Override public long getSize() { return 5L * 1024 * 1024 + 1L; }
                @Override public InputStream getInputStream() { return new ByteArrayInputStream(MINIMAL_PNG); }
            };
            assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class, () -> cloudService.store(oversized)).getStatusCode());

            assertTrue(appender.list.stream().anyMatch(e -> e.getFormattedMessage().contains("timed out")));
            assertTrue(appender.list.stream().anyMatch(e -> e.getFormattedMessage().contains("Cloudinary upload failed")));
            for (ILoggingEvent event : appender.list) {
                assertFalse(event.getFormattedMessage().contains("SUPER_SECRET_CLOUD_KEY"));
            }

            // Local storage still stores, serves, cleans up safely, and rejects traversal
            ImageStorageService localService = new ImageStorageService(tempDir.toString(), "local", "", "", "");
            ImageStorageService.StoredImage localStored = localService.store(validPng);
            Path diskFile = localService.getImagePath(localStored.filename());
            assertTrue(Files.isRegularFile(diskFile));
            localService.delete(localStored.filename());
            assertFalse(Files.exists(diskFile));
            assertEquals(HttpStatus.BAD_REQUEST,
                assertThrows(ResponseStatusException.class, () -> localService.getImagePath("../secret.png")).getStatusCode());
        } finally {
            storageLogger.detachAppender(appender);
        }
    }

    @FunctionalInterface
    private interface SendAction {
        int execute() throws IOException, InterruptedException;
    }

    @FunctionalInterface
    private interface UploadAction {
        Map<?, ?> run() throws IOException;
    }

    private static final class StubHttpClient extends HttpClient {
        private final SendAction action;

        private StubHttpClient(SendAction action) {
            this.action = action;
        }

        @Override public Optional<CookieHandler> cookieHandler() { return Optional.empty(); }
        @Override public Optional<Duration> connectTimeout() { return Optional.of(Duration.ofSeconds(5)); }
        @Override public Redirect followRedirects() { return Redirect.NEVER; }
        @Override public Optional<ProxySelector> proxy() { return Optional.empty(); }
        @Override public SSLContext sslContext() { return null; }
        @Override public SSLParameters sslParameters() { return null; }
        @Override public Optional<Authenticator> authenticator() { return Optional.empty(); }
        @Override public Version version() { return Version.HTTP_2; }
        @Override public Optional<Executor> executor() { return Optional.empty(); }

        @Override
        @SuppressWarnings("unchecked")
        public <T> HttpResponse<T> send(HttpRequest request, HttpResponse.BodyHandler<T> handler)
            throws IOException, InterruptedException {
            int code = action.execute();
            return (HttpResponse<T>) new HttpResponse<String>() {
                @Override public int statusCode() { return code; }
                @Override public HttpRequest request() { return request; }
                @Override public Optional<HttpResponse<String>> previousResponse() { return Optional.empty(); }
                @Override public HttpHeaders headers() { return HttpHeaders.of(Map.of(), (a, b) -> true); }
                @Override public String body() { return ""; }
                @Override public Optional<SSLSession> sslSession() { return Optional.empty(); }
                @Override public URI uri() { return request.uri(); }
                @Override public Version version() { return Version.HTTP_2; }
            };
        }

        @Override
        public <T> CompletableFuture<HttpResponse<T>> sendAsync(HttpRequest r, HttpResponse.BodyHandler<T> h) {
            throw new UnsupportedOperationException();
        }

        @Override
        public <T> CompletableFuture<HttpResponse<T>> sendAsync(
            HttpRequest r, HttpResponse.BodyHandler<T> h, HttpResponse.PushPromiseHandler<T> p
        ) {
            throw new UnsupportedOperationException();
        }
    }
}
