package com.portfolio.config;

import jakarta.persistence.OptimisticLockException;
import org.hibernate.exception.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.sql.DataTruncation;
import java.sql.SQLException;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log =
        LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, Object>> handleMaxUploadSizeExceeded(
        MaxUploadSizeExceededException ex
    ) {
        log.warn("Upload size limit exceeded: {}", ex.getMessage());

        return buildResponse(
            HttpStatus.PAYLOAD_TOO_LARGE,
            "Uploaded file exceeds the maximum permitted size of 5 MB."
        );
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidationExceptions(
        MethodArgumentNotValidException ex
    ) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            fieldErrors.put(error.getField(), error.getDefaultMessage());
        }

        String primaryMessage = fieldErrors.values().stream()
            .findFirst()
            .orElse("Validation failed for the request.");

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", Instant.now().toString());
        body.put("status", HttpStatus.BAD_REQUEST.value());
        body.put("error", HttpStatus.BAD_REQUEST.getReasonPhrase());
        body.put("message", primaryMessage);
        body.put("errors", fieldErrors);

        return ResponseEntity
            .status(HttpStatus.BAD_REQUEST)
            .body(body);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> handleNotReadable(
        HttpMessageNotReadableException ex
    ) {
        log.warn("Malformed HTTP request body ({})", ex.getClass().getSimpleName());

        return buildResponse(
            HttpStatus.BAD_REQUEST,
            "Malformed or unreadable JSON request body."
        );
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, Object>> handleTypeMismatch(
        MethodArgumentTypeMismatchException ex
    ) {
        log.warn("Invalid parameter '{}' ({})", ex.getName(), ex.getClass().getSimpleName());

        return buildResponse(
            HttpStatus.BAD_REQUEST,
            "Invalid value for parameter '" + ex.getName() + "'."
        );
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<Map<String, Object>> handleMissingParameter(
        MissingServletRequestParameterException ex
    ) {
        return buildResponse(
            HttpStatus.BAD_REQUEST,
            "Required parameter '" + ex.getParameterName() + "' is missing."
        );
    }

    @ExceptionHandler(MissingServletRequestPartException.class)
    public ResponseEntity<Map<String, Object>> handleMissingPart(
        MissingServletRequestPartException ex
    ) {
        return buildResponse(
            HttpStatus.BAD_REQUEST,
            "Required request part '" + ex.getRequestPartName() + "' is missing."
        );
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<Map<String, Object>> handleMethodNotSupported(
        HttpRequestMethodNotSupportedException ex
    ) {
        return buildResponse(
            HttpStatus.METHOD_NOT_ALLOWED,
            "HTTP method '" + ex.getMethod() + "' is not supported for this endpoint."
        );
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<Map<String, Object>> handleNoResourceFound(
        NoResourceFoundException ex
    ) {
        return buildResponse(
            HttpStatus.NOT_FOUND,
            "Requested resource was not found."
        );
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> handleDataIntegrityViolation(
        DataIntegrityViolationException ex
    ) {
        ConstraintClassification classification = classifyDataIntegrityViolation(ex);

        if (classification == ConstraintClassification.UNIQUE_CONFLICT) {
            log.warn("Database unique constraint conflict ({})", ex.getClass().getSimpleName());
            return buildResponse(
                HttpStatus.CONFLICT,
                "A record with the same unique identifier already exists."
            );
        }

        if (classification == ConstraintClassification.FOREIGN_KEY_CONFLICT) {
            log.warn("Database referential integrity conflict ({})", ex.getClass().getSimpleName());
            return buildResponse(
                HttpStatus.CONFLICT,
                "The operation conflicts with existing related records."
            );
        }

        if (classification == ConstraintClassification.CLIENT_DATA_CONSTRAINT) {
            log.warn("Database client data constraint violation ({})", ex.getClass().getSimpleName());
            return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Submitted data violates field size or value constraints."
            );
        }

        log.error("Unclassified data integrity failure", ex);
        return buildResponse(
            HttpStatus.INTERNAL_SERVER_ERROR,
            "A database persistence error occurred."
        );
    }

    @ExceptionHandler({
        ObjectOptimisticLockingFailureException.class,
        OptimisticLockingFailureException.class,
        OptimisticLockException.class
    })
    public ResponseEntity<Map<String, Object>> handleOptimisticLockConflict(
        Exception ex
    ) {
        log.warn("Optimistic locking conflict ({})", ex.getClass().getSimpleName());
        return buildResponse(
            HttpStatus.CONFLICT,
            "Another administrator updated this content while you were editing. Reload the latest version before saving again."
        );
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleResponseStatus(
        ResponseStatusException ex
    ) {
        int statusCode = ex.getStatusCode().value();
        HttpStatus resolved = HttpStatus.resolve(statusCode);
        String reasonPhrase = resolved != null ? resolved.getReasonPhrase() : ex.getStatusCode().toString();

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", Instant.now().toString());
        body.put("status", statusCode);
        body.put("error", reasonPhrase);
        body.put("message", ex.getReason() != null ? ex.getReason() : ex.getMessage());

        return ResponseEntity
            .status(ex.getStatusCode())
            .headers(ex.getHeaders())
            .body(body);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleGeneralException(
        Exception ex
    ) {
        log.error("Unhandled server exception: {}", ex.getMessage(), ex);

        return buildResponse(
            HttpStatus.INTERNAL_SERVER_ERROR,
            "An unexpected error occurred. Please try again later."
        );
    }

    private ResponseEntity<Map<String, Object>> buildResponse(HttpStatus status, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", Instant.now().toString());
        body.put("status", status.value());
        body.put("error", status.getReasonPhrase());
        body.put("message", message);

        return ResponseEntity
            .status(status)
            .body(body);
    }

    private ConstraintClassification classifyDataIntegrityViolation(Throwable root) {
        Throwable cursor = root;
        String constraintName = null;
        int depth = 0;
        while (cursor != null && depth < 12) {
            if (cursor instanceof ConstraintViolationException hbmEx) {
                if (hbmEx.getKind() == ConstraintViolationException.ConstraintKind.UNIQUE) {
                    return ConstraintClassification.UNIQUE_CONFLICT;
                }
                if (constraintName == null && hbmEx.getConstraintName() != null) {
                    constraintName = hbmEx.getConstraintName();
                }
            }
            if (cursor instanceof DataTruncation) {
                return ConstraintClassification.CLIENT_DATA_CONSTRAINT;
            }
            if (cursor instanceof SQLException sqlEx) {
                int vendorCode = sqlEx.getErrorCode();
                String sqlState = sqlEx.getSQLState();
                // SQL Server 2627 (PK/UQ violation) and 2601 (duplicate key row), or ANSI SQLState 23505
                if (vendorCode == 2627 || vendorCode == 2601 || "23505".equals(sqlState)) {
                    return ConstraintClassification.UNIQUE_CONFLICT;
                }
                // Explicit ANSI SQLStates for FK (23503) and CHECK / NOT NULL / truncation (23514, 23502, 22001)
                if ("23503".equals(sqlState)) {
                    return ConstraintClassification.FOREIGN_KEY_CONFLICT;
                }
                if ("23514".equals(sqlState) || "23502".equals(sqlState) || "22001".equals(sqlState)) {
                    return ConstraintClassification.CLIENT_DATA_CONSTRAINT;
                }
                // SQL Server 547 covers BOTH foreign-key and CHECK constraints
                if (vendorCode == 547) {
                    return classifySqlServer547(sqlEx, constraintName);
                }
                // SQL Server 515 (NULL into NOT NULL), 2628 / 8152 (string/binary truncation)
                if (vendorCode == 515 || vendorCode == 2628 || vendorCode == 8152) {
                    return ConstraintClassification.CLIENT_DATA_CONSTRAINT;
                }
            }
            cursor = cursor.getCause();
            depth++;
        }
        return ConstraintClassification.UNKNOWN;
    }

    private ConstraintClassification classifySqlServer547(SQLException sqlEx, String constraintName) {
        String msg = sqlEx.getMessage() == null ? "" : sqlEx.getMessage().toUpperCase(Locale.ROOT);
        if (msg.contains("REFERENCE CONSTRAINT")
            || msg.contains("FOREIGN KEY CONSTRAINT")
            || msg.contains("FOREIGN KEY SAME TABLE CONSTRAINT")) {
            return ConstraintClassification.FOREIGN_KEY_CONFLICT;
        }
        if (msg.contains("CHECK CONSTRAINT")) {
            return ConstraintClassification.CLIENT_DATA_CONSTRAINT;
        }
        if (constraintName != null) {
            String upperConstraint = constraintName.trim().toUpperCase(Locale.ROOT);
            if (upperConstraint.startsWith("FK_")) {
                return ConstraintClassification.FOREIGN_KEY_CONFLICT;
            }
            if (upperConstraint.startsWith("CHK_") || upperConstraint.startsWith("CK_")) {
                return ConstraintClassification.CLIENT_DATA_CONSTRAINT;
            }
        }
        return ConstraintClassification.UNKNOWN;
    }

    private enum ConstraintClassification {
        UNIQUE_CONFLICT,
        FOREIGN_KEY_CONFLICT,
        CLIENT_DATA_CONSTRAINT,
        UNKNOWN
    }
}
