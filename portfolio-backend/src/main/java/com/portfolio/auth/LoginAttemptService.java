package com.portfolio.auth;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/**
 * In-memory dual-bucket login rate limiter tracking per-IP and per-(IP, email) failure windows.
 *
 * Note: State is local to a single JVM instance and is not synchronized across horizontal replicas.
 */
@Service
public class LoginAttemptService {

    static final int DEFAULT_MAX_ACCOUNT_ATTEMPTS = 5;
    static final int DEFAULT_MAX_IP_ATTEMPTS = 15;
    static final long DEFAULT_WINDOW_MS = 15 * 60 * 1000L;
    static final int DEFAULT_MAX_TRACKED_ENTRIES = 10_000;
    private static final String UNKNOWN_IP = "unknown";

    private final Clock clock;
    private final int maxAccountAttempts;
    private final int maxIpAttempts;
    private final int maxGlobalEmailAttempts;
    private final long windowMs;
    private final int maxTrackedEntries;

    private final Map<AttemptKey, AttemptWindow> accountAttempts = new LinkedHashMap<>();
    private final Map<String, AttemptWindow> ipAttempts = new LinkedHashMap<>();
    private final Map<String, AttemptWindow> globalEmailAttempts = new LinkedHashMap<>();

    public LoginAttemptService() {
        this(
            Clock.systemUTC(),
            DEFAULT_MAX_ACCOUNT_ATTEMPTS,
            DEFAULT_MAX_IP_ATTEMPTS,
            DEFAULT_WINDOW_MS,
            DEFAULT_MAX_TRACKED_ENTRIES
        );
    }

    @Autowired
    public LoginAttemptService(
        @Value("${app.security.login-rate-limit.account-max-attempts:5}") int maxAccountAttempts,
        @Value("${app.security.login-rate-limit.ip-max-attempts:15}") int maxIpAttempts,
        @Value("${app.security.login-rate-limit.window-ms:900000}") long windowMs,
        @Value("${app.security.login-rate-limit.max-tracked-entries:10000}") int maxTrackedEntries
    ) {
        this(Clock.systemUTC(), maxAccountAttempts, maxIpAttempts, windowMs, maxTrackedEntries);
    }

    LoginAttemptService(
        Clock clock,
        int maxAccountAttempts,
        int maxIpAttempts,
        long windowMs,
        int maxTrackedEntries
    ) {
        this.clock = clock;
        this.maxAccountAttempts = Math.max(1, maxAccountAttempts);
        this.maxIpAttempts = Math.max(this.maxAccountAttempts, maxIpAttempts);
        this.maxGlobalEmailAttempts = Math.max(this.maxAccountAttempts * 2, this.maxIpAttempts);
        this.windowMs = Math.max(1_000L, windowMs);
        this.maxTrackedEntries = Math.max(10, maxTrackedEntries);
    }

    public synchronized long getRetryAfterSeconds(String email) {
        return getRetryAfterSeconds(UNKNOWN_IP, email);
    }

    public synchronized long getRetryAfterSeconds(String clientIp, String email) {
        long now = clock.millis();
        removeExpiredWindows(ipAttempts, now);
        removeExpiredWindows(accountAttempts, now);
        removeExpiredWindows(globalEmailAttempts, now);

        String normalizedIp = normalizeIp(clientIp);
        String normalizedEmail = normalizeEmail(email);

        long ipRetry = retryAfterForWindow(ipAttempts.get(normalizedIp), maxIpAttempts, now);
        long accountRetry = retryAfterForWindow(
            accountAttempts.get(new AttemptKey(normalizedIp, normalizedEmail)),
            maxAccountAttempts,
            now
        );
        long globalEmailRetry = normalizedEmail.isEmpty()
            ? 0
            : retryAfterForWindow(globalEmailAttempts.get(normalizedEmail), maxGlobalEmailAttempts, now);

        return Math.max(ipRetry, Math.max(accountRetry, globalEmailRetry));
    }

    public synchronized void recordFailure(String email) {
        recordFailure(UNKNOWN_IP, email);
    }

    public synchronized void recordFailure(String clientIp, String email) {
        long now = clock.millis();
        removeExpiredWindows(ipAttempts, now);
        removeExpiredWindows(accountAttempts, now);
        removeExpiredWindows(globalEmailAttempts, now);

        String normalizedIp = normalizeIp(clientIp);
        String normalizedEmail = normalizeEmail(email);
        AttemptKey accountKey = new AttemptKey(normalizedIp, normalizedEmail);

        // If the IP is already blocked, refresh its failure count without allowing new email keys to bloat accountAttempts.
        AttemptWindow existingIpWindow = ipAttempts.get(normalizedIp);
        if (existingIpWindow != null && existingIpWindow.failedAttempts >= maxIpAttempts) {
            existingIpWindow.failedAttempts++;
            return;
        }

        incrementBucket(ipAttempts, normalizedIp, maxIpAttempts, now);
        incrementBucket(accountAttempts, accountKey, maxAccountAttempts, now);
        if (!normalizedEmail.isEmpty()) {
            incrementBucket(globalEmailAttempts, normalizedEmail, maxGlobalEmailAttempts, now);
        }
    }

    public synchronized void reset(String email) {
        reset(UNKNOWN_IP, email);
    }

    public synchronized void reset(String clientIp, String email) {
        long now = clock.millis();
        removeExpiredWindows(ipAttempts, now);
        removeExpiredWindows(accountAttempts, now);
        removeExpiredWindows(globalEmailAttempts, now);

        String normalizedIp = normalizeIp(clientIp);
        String normalizedEmail = normalizeEmail(email);

        if (!normalizedEmail.isEmpty()) {
            globalEmailAttempts.remove(normalizedEmail);
        }

        AttemptWindow clearedAccount = accountAttempts.remove(new AttemptKey(normalizedIp, normalizedEmail));
        if (clearedAccount != null && clearedAccount.failedAttempts > 0) {
            AttemptWindow ipWindow = ipAttempts.get(normalizedIp);
            if (ipWindow != null) {
                ipWindow.failedAttempts -= clearedAccount.failedAttempts;
                if (ipWindow.failedAttempts <= 0) {
                    ipAttempts.remove(normalizedIp);
                }
            }
        }
    }

    synchronized int getTrackedAccountBucketCount() {
        return accountAttempts.size();
    }

    synchronized int getTrackedIpBucketCount() {
        return ipAttempts.size();
    }

    private <K> void incrementBucket(Map<K, AttemptWindow> map, K key, int lockThreshold, long now) {
        AttemptWindow window = map.get(key);
        if (window == null) {
            if (map.size() >= maxTrackedEntries) {
                evictOne(map, lockThreshold);
            }
            window = new AttemptWindow(now);
            map.put(key, window);
        }
        window.failedAttempts++;
    }

    // Prefer evicting an unlocked entry so bogus probes cannot displace active lockouts;
    // only evict the oldest locked entry if the entire bounded map is full of active lockouts.
    private <K> void evictOne(Map<K, AttemptWindow> map, int lockThreshold) {
        Iterator<Map.Entry<K, AttemptWindow>> it = map.entrySet().iterator();
        while (it.hasNext()) {
            if (it.next().getValue().failedAttempts < lockThreshold) {
                it.remove();
                return;
            }
        }
        Iterator<Map.Entry<K, AttemptWindow>> fallbackIt = map.entrySet().iterator();
        if (fallbackIt.hasNext()) {
            fallbackIt.next();
            fallbackIt.remove();
        }
    }

    private long retryAfterForWindow(AttemptWindow window, int threshold, long now) {
        if (window == null || window.failedAttempts < threshold) {
            return 0;
        }
        long remaining = window.windowStart + windowMs - now;
        return Math.max(1, (remaining + 999) / 1000);
    }

    private <K> void removeExpiredWindows(Map<K, AttemptWindow> map, long now) {
        Iterator<Map.Entry<K, AttemptWindow>> iterator = map.entrySet().iterator();
        while (iterator.hasNext()) {
            AttemptWindow window = iterator.next().getValue();
            if (now - window.windowStart >= windowMs) {
                iterator.remove();
            }
        }
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizeIp(String clientIp) {
        if (clientIp == null || clientIp.isBlank()) {
            return UNKNOWN_IP;
        }
        return clientIp.trim();
    }

    private record AttemptKey(String ip, String email) {}

    private static class AttemptWindow {
        private final long windowStart;
        private int failedAttempts;

        private AttemptWindow(long windowStart) {
            this.windowStart = windowStart;
            this.failedAttempts = 0;
        }
    }
}
