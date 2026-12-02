package com.portfolio.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.function.Supplier;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
        @Valid @RequestBody LoginRequest request,
        HttpServletRequest httpRequest
    ) {
        String clientIp = resolveClientIp(httpRequest);
        return executeLogin(() -> authService.login(request, clientIp));
    }

    ResponseEntity<?> login(LoginRequest request) {
        return executeLogin(() -> authService.login(request));
    }

    private ResponseEntity<?> executeLogin(Supplier<LoginResponse> loginAction) {
        try {
            return ResponseEntity.ok(loginAction.get());
        } catch (LoginRateLimitException exception) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header(HttpHeaders.RETRY_AFTER,
                            String.valueOf(exception.getRetryAfterSeconds()))
                    .body(Map.of("message", "Too many failed login attempts. Please try again later."));
        } catch (AuthenticationException exception) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid email or password."));
        }
    }

    private String resolveClientIp(HttpServletRequest httpRequest) {
        if (httpRequest == null) {
            return "unknown";
        }
        // Relies on server.forward-headers-strategy=native so Tomcat resolves trusted proxy hops
        // instead of allowing clients to spoof X-Forwarded-For index 0.
        return httpRequest.getRemoteAddr() != null ? httpRequest.getRemoteAddr() : "unknown";
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(Authentication authentication) {
        if (authentication != null) {
            authService.logout(authentication.getName());
        }
    }
}