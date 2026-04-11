package com.pulseops.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pulseops.exception.AuthenticationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Authentication REST Controller
 * Endpoints for user login, token validation
 */
@Slf4j
@RestController
@RequestMapping("/auth")
@CrossOrigin(origins = "*", maxAge = 3600)
public class AuthController {

    @Autowired
    private AuthService authService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * User login endpoint
     * Generates JWT access and refresh tokens
     */
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        try {
            log.info("Login request received for: {}", request.getEmail());
            
            if (request.getEmail() == null || request.getPassword() == null) {
                return ResponseEntity.badRequest()
                        .body(new ErrorResponse("Email and password are required"));
            }

            LoginResponse response = authService.authenticate(request);
            
            log.info("Login successful for: {}", request.getEmail());
            return ResponseEntity.ok(response);

        } catch (AuthenticationException ex) {
            log.error("Authentication failed: {}", ex.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(new ErrorResponse(ex.getMessage()));
        } catch (Exception ex) {
            log.error("Login error", ex);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Login failed: " + ex.getMessage()));
        }
    }

    /**
     * Token validation endpoint
     * Validates JWT token and returns claims
     */
    @PostMapping("/validate")
    public ResponseEntity<?> validateToken(@RequestBody ValidateTokenRequest request) {
        try {
            log.debug("Token validation request received");
            
            if (request.getToken() == null || request.getToken().isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(new ErrorResponse("Token is required"));
            }

            ValidateTokenResponse response = authService.validateToken(request.getToken());
            
            if (response.getValid()) {
                return ResponseEntity.ok(response);
            } else {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(response);
            }

        } catch (Exception ex) {
            log.error("Token validation error", ex);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Validation failed: " + ex.getMessage()));
        }
    }

    /**
     * Health check endpoint
     */
    @GetMapping("/health")
    public ResponseEntity<?> health() {
        return ResponseEntity.ok(HealthResponse.builder()
                .status("UP")
                .service("pulseops-core-service")
                .message("Auth service is healthy")
                .build());
    }

    /**
     * Error response wrapper
     */
    public static class ErrorResponse {
        public String error;
        public long timestamp;

        public ErrorResponse(String error) {
            this.error = error;
            this.timestamp = System.currentTimeMillis();
        }

        public String getError() {
            return error;
        }

        public long getTimestamp() {
            return timestamp;
        }
    }
}
