
package com.portfolio.storage;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.SocketTimeoutException;
import java.net.URI;
import java.net.http.HttpTimeoutException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.Arrays;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.TimeoutException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class ImageStorageService {

    private static final Logger log = LoggerFactory.getLogger(ImageStorageService.class);
    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024;
    private static final int DEFAULT_CLOUDINARY_TIMEOUT_SECONDS = 15;
    private static final String CLOUDINARY_PREFIX = "webora_";
    private static final String LOCAL_UPLOAD_PREFIX = "/api/public/uploads/";
    private static final Pattern LOCAL_FILENAME_PATTERN = Pattern.compile(
        "[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\\.(png|jpg|webp)"
    );
    private static final Pattern CLOUDINARY_ID_PATTERN = Pattern.compile(
        "webora_[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}"
    );
    private static final Pattern CLOUDINARY_SEGMENT_PATTERN = Pattern.compile(
        "(webora_[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})(?:\\.(?:png|jpe?g|webp))?"
    );

    private final Path uploadDirectory;
    private final String provider;
    private final String cloudName;
    private final int cloudinaryTimeoutSeconds;
    private final Cloudinary cloudinary;

    public ImageStorageService(
        String uploadDir,
        String provider,
        String cloudName,
        String apiKey,
        String apiSecret
    ) {
        this(uploadDir, provider, cloudName, apiKey, apiSecret, DEFAULT_CLOUDINARY_TIMEOUT_SECONDS, null);
    }

    @Autowired
    public ImageStorageService(
        @Value("${app.upload.dir:uploads}") String uploadDir,
        @Value("${app.upload.provider:}") String provider,
        @Value("${cloudinary.cloud-name:}") String cloudName,
        @Value("${cloudinary.api-key:}") String apiKey,
        @Value("${cloudinary.api-secret:}") String apiSecret,
        @Value("${cloudinary.timeout-seconds:15}") int cloudinaryTimeoutSeconds
    ) {
        this(uploadDir, provider, cloudName, apiKey, apiSecret, cloudinaryTimeoutSeconds, null);
    }

    public ImageStorageService(
        String uploadDir,
        String provider,
        String cloudName,
        String apiKey,
        String apiSecret,
        int cloudinaryTimeoutSeconds,
        Cloudinary cloudinaryOverride
    ) {
        if (provider == null || provider.isBlank()) {
            throw new IllegalStateException(
                "Upload storage provider (APP_UPLOAD_PROVIDER) must be explicitly configured ('cloudinary' or 'local')"
            );
        }

        this.provider = provider.trim().toLowerCase(Locale.ROOT);
        this.cloudName = cloudName == null ? "" : cloudName.trim();
        this.cloudinaryTimeoutSeconds = Math.max(1, cloudinaryTimeoutSeconds);

        this.uploadDirectory = Path.of(uploadDir)
            .toAbsolutePath()
            .normalize();

        if (!this.provider.equals("local") &&
            !this.provider.equals("cloudinary")) {
            throw new IllegalStateException(
                "Unsupported image storage provider: " + provider
            );
        }

        if (this.provider.equals("cloudinary")) {
            if (this.cloudName.isBlank() ||
                apiKey == null || apiKey.isBlank() ||
                apiSecret == null || apiSecret.isBlank()) {
                throw new IllegalStateException(
                    "Cloudinary credentials are missing"
                );
            }

            // cloudinary-core Configuration reads integer "timeout" (seconds) and applies it to
            // Apache HttpClient5 connectTimeout, connectionRequestTimeout, and responseTimeout.
            this.cloudinary = cloudinaryOverride != null
                ? cloudinaryOverride
                : new Cloudinary(
                    ObjectUtils.asMap(
                        "cloud_name", this.cloudName,
                        "api_key", apiKey,
                        "api_secret", apiSecret,
                        "secure", true,
                        "timeout", this.cloudinaryTimeoutSeconds
                    )
                );
        } else {
            this.cloudinary = null;

            try {
                Files.createDirectories(uploadDirectory);
            } catch (IOException e) {
                throw new IllegalStateException(
                    "Could not initialize local image storage", e
                );
            }
        }
    }

    public StoredImage store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Please select an image"
            );
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Image size must not exceed 5 MB"
            );
        }

        try {
            byte[] header = new byte[12];
            int headerRead;
            try (InputStream headerStream = file.getInputStream()) {
                headerRead = headerStream.readNBytes(header, 0, header.length);
            }

            String extension = detectExtension(Arrays.copyOf(header, headerRead));
            if (extension == null) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only valid PNG, JPG and WEBP images are allowed"
                );
            }

            String contentType = switch (extension) {
                case "png" -> "image/png";
                case "webp" -> "image/webp";
                default -> "image/jpeg";
            };

            if (provider.equals("cloudinary")) {
                byte[] bytes = file.getBytes();
                if (bytes.length > MAX_FILE_SIZE) {
                    throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Image size must not exceed 5 MB"
                    );
                }
                return storeInCloudinary(
                    bytes, extension, contentType
                );
            }

            return storeLocally(
                file, extension, contentType
            );

        } catch (ResponseStatusException e) {
            throw e;
        } catch (IOException e) {
            log.error("Failed to read or write uploaded image stream ({})", e.getClass().getSimpleName(), e);
            throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Image upload failed",
                e
            );
        }
    }

    private StoredImage storeLocally(
        MultipartFile file,
        String extension,
        String contentType
    ) throws IOException {

        String filename = UUID.randomUUID() + "." + extension;

        Path destination = uploadDirectory
            .resolve(filename)
            .normalize();

        if (!destination.startsWith(uploadDirectory)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid filename"
            );
        }

        long written = 0L;
        byte[] buffer = new byte[8192];
        try (InputStream in = file.getInputStream();
             OutputStream out = Files.newOutputStream(destination, StandardOpenOption.CREATE_NEW)) {
            int read;
            while ((read = in.read(buffer)) != -1) {
                written += read;
                if (written > MAX_FILE_SIZE) {
                    throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Image size must not exceed 5 MB"
                    );
                }
                out.write(buffer, 0, read);
            }
        } catch (IOException | RuntimeException ex) {
            try {
                Files.deleteIfExists(destination);
            } catch (IOException cleanupEx) {
                log.warn("Failed to remove incomplete upload {}", filename, cleanupEx);
            }
            throw ex;
        }

        return new StoredImage(
            filename,
            LOCAL_UPLOAD_PREFIX + filename,
            contentType,
            written
        );
    }

    private StoredImage storeInCloudinary(
        byte[] bytes,
        String extension,
        String contentType
    ) {

        String publicId = CLOUDINARY_PREFIX + UUID.randomUUID();

        try {
            Map<?, ?> result = cloudinary.uploader().upload(
                bytes,
                ObjectUtils.asMap(
                    "public_id", publicId,
                    "resource_type", "image",
                    "overwrite", false,
                    "format", extension
                )
            );

            Object secureUrlObj = result != null ? result.get("secure_url") : null;
            String secureUrl = secureUrlObj != null ? String.valueOf(secureUrlObj) : null;

            if (secureUrl == null || secureUrl.isBlank()) {
                log.error("Cloudinary upload succeeded without a secure_url for publicId={}", publicId);
                throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Image storage provider returned an incomplete response"
                );
            }

            return new StoredImage(
                publicId,
                secureUrl,
                contentType,
                bytes.length
            );
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            if (isTimeoutException(e)) {
                log.error("Cloudinary upload timed out after {}s for publicId={}", cloudinaryTimeoutSeconds, publicId, e);
                throw new ResponseStatusException(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "Image upload to storage provider timed out. Please try again.",
                    e
                );
            }
            log.error("Cloudinary upload failed for publicId={} ({})", publicId, e.getClass().getSimpleName(), e);
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Image storage provider failed while saving the image. Please try again later.",
                e
            );
        }
    }

    public Path getImagePath(String filename) {
        if (filename == null || !LOCAL_FILENAME_PATTERN.matcher(filename).matches()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid image filename"
            );
        }

        Path path = uploadDirectory
            .resolve(filename)
            .normalize();

        if (!path.startsWith(uploadDirectory) ||
            !Files.isRegularFile(path)) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Image not found"
            );
        }

        return path;
    }

    public void delete(String filename) {
        if (filename == null || filename.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid image identifier"
            );
        }

        if (filename.startsWith(CLOUDINARY_PREFIX)) {
            deleteFromCloudinary(filename);
            return;
        }

        Path path = getImagePath(filename);

        try {
            Files.deleteIfExists(path);
        } catch (IOException e) {
            log.error("Failed to delete local image {}", filename, e);
            throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Could not delete image",
                e
            );
        }
    }

    /**
     * Best-effort idempotent deletion used by post-commit cleanup listeners.
     * Never propagates provider errors so committed content changes are never disrupted.
     */
    public void deleteManagedAssetBestEffort(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            return;
        }

        if (identifier.startsWith(CLOUDINARY_PREFIX)) {
            if (cloudinary == null) {
                log.debug("Skipping Cloudinary asset cleanup for {} because active provider is local", identifier);
                return;
            }
            try {
                deleteFromCloudinary(identifier);
            } catch (Exception ex) {
                log.warn("Post-commit Cloudinary asset cleanup failed for {}: {}", identifier, ex.getMessage());
            }
            return;
        }

        if (!LOCAL_FILENAME_PATTERN.matcher(identifier).matches()) {
            return;
        }

        try {
            Path path = uploadDirectory.resolve(identifier).normalize();
            if (path.startsWith(uploadDirectory)) {
                Files.deleteIfExists(path);
            }
        } catch (IOException ex) {
            log.warn("Post-commit local asset cleanup failed for {}: {}", identifier, ex.getMessage());
        }
    }

    /**
     * Extracts the WEBORA-owned local filename or Cloudinary public_id from a persisted URL.
     * Returns empty for external URLs so WEBORA never deletes third-party or unowned assets.
     */
    public Optional<String> extractManagedAssetId(String url) {
        if (url == null || url.isBlank()) {
            return Optional.empty();
        }
        String trimmed = url.trim();
        if (trimmed.startsWith(LOCAL_UPLOAD_PREFIX)) {
            String candidate = trimmed.substring(LOCAL_UPLOAD_PREFIX.length());
            int queryIdx = candidate.indexOf('?');
            if (queryIdx >= 0) {
                candidate = candidate.substring(0, queryIdx);
            }
            if (LOCAL_FILENAME_PATTERN.matcher(candidate).matches()) {
                return Optional.of(candidate);
            }
            return Optional.empty();
        }

        try {
            URI uri = URI.create(trimmed);
            String host = uri.getHost();
            String path = uri.getPath();
            if (host != null && "res.cloudinary.com".equalsIgnoreCase(host) && path != null) {
                if (!cloudName.isBlank() && !path.startsWith("/" + cloudName + "/")) {
                    return Optional.empty();
                }
                int lastSlash = path.lastIndexOf('/');
                String lastSegment = lastSlash >= 0 ? path.substring(lastSlash + 1) : path;
                Matcher matcher = CLOUDINARY_SEGMENT_PATTERN.matcher(lastSegment);
                if (matcher.matches()) {
                    return Optional.of(matcher.group(1));
                }
            }
        } catch (IllegalArgumentException ignored) {
            return Optional.empty();
        }
        return Optional.empty();
    }

    private void deleteFromCloudinary(String publicId) {
        if (cloudinary == null || !CLOUDINARY_ID_PATTERN.matcher(publicId).matches()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid Cloudinary image identifier"
            );
        }

        try {
            Map<?, ?> result = cloudinary.uploader().destroy(
                publicId,
                ObjectUtils.asMap(
                    "resource_type", "image",
                    "invalidate", true
                )
            );

            String status = result != null ? String.valueOf(result.get("result")) : "null";

            if (!"ok".equals(status) &&
                !"not found".equals(status)) {
                log.error("Unexpected Cloudinary destroy result '{}' for publicId={}", status, publicId);
                throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Image storage provider failed to delete image"
                );
            }

        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            if (isTimeoutException(e)) {
                log.error("Cloudinary delete timed out after {}s for publicId={}", cloudinaryTimeoutSeconds, publicId, e);
                throw new ResponseStatusException(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "Image storage delete request timed out",
                    e
                );
            }
            log.error("Cloudinary delete failed for publicId={} ({})", publicId, e.getClass().getSimpleName(), e);
            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "Image storage provider failed to delete image",
                e
            );
        }
    }

    private boolean isTimeoutException(Throwable throwable) {
        Throwable cursor = throwable;
        int depth = 0;
        while (cursor != null && depth < 10) {
            if (cursor instanceof SocketTimeoutException
                || cursor instanceof TimeoutException
                || cursor instanceof HttpTimeoutException
                || cursor.getClass().getSimpleName().contains("Timeout")) {
                return true;
            }
            cursor = cursor.getCause();
            depth++;
        }
        return false;
    }

    private String detectExtension(byte[] bytes) {
        if (bytes.length >= 8 &&
            (bytes[0] & 0xFF) == 0x89 &&
            bytes[1] == 0x50 &&
            bytes[2] == 0x4E &&
            bytes[3] == 0x47 &&
            bytes[4] == 0x0D &&
            bytes[5] == 0x0A &&
            bytes[6] == 0x1A &&
            bytes[7] == 0x0A) {
            return "png";
        }

        if (bytes.length >= 3 &&
            (bytes[0] & 0xFF) == 0xFF &&
            (bytes[1] & 0xFF) == 0xD8 &&
            (bytes[2] & 0xFF) == 0xFF) {
            return "jpg";
        }

        if (bytes.length >= 12 &&
            bytes[0] == 'R' &&
            bytes[1] == 'I' &&
            bytes[2] == 'F' &&
            bytes[3] == 'F' &&
            bytes[8] == 'W' &&
            bytes[9] == 'E' &&
            bytes[10] == 'B' &&
            bytes[11] == 'P') {
            return "webp";
        }

        return null;
    }

    public record StoredImage(
        String filename,
        String url,
        String contentType,
        long size
    ) {}
}
