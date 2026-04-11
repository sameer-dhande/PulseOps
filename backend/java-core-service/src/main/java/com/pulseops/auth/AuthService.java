package com.pulseops.auth;

import com.pulseops.exception.AuthenticationException;
import com.pulseops.util.JwtUtil;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.NoOpPasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Authentication Service - Handles user login, token validation, and JWT operations
 */
@Slf4j
@Service
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtUtil jwtUtil;

    @Value("${jwt.expiration}")
    private long jwtExpiration;

    /**
     * Authenticate user and generate JWT tokens
     * 
     * In production: Use BCryptPasswordEncoder or similar
     * For demo: Using NoOp encoder (NOT SECURE)
     */
    public LoginResponse authenticate(LoginRequest request) {
        log.info("Authentication attempt for email: {}", request.getEmail());

        // Find user by email
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> {
                    log.warn("User not found: {}", request.getEmail());
                    return new AuthenticationException("Invalid email or password");
                });

        // Verify password (demo: plain text comparison - NOT for production!)
        if (!user.getPassword().equals(request.getPassword())) {
            log.warn("Invalid password for user: {}", request.getEmail());
            throw new AuthenticationException("Invalid email or password");
        }

        // Check if user is active
        if (!user.getActive()) {
            log.warn("User account is inactive: {}", request.getEmail());
            throw new AuthenticationException("User account is inactive");
        }

        // Generate tokens
        String accessToken = jwtUtil.generateAccessToken(user.getEmail(), user.getId().toString());
        String refreshToken = jwtUtil.generateRefreshToken(user.getEmail(), user.getId().toString());

        log.info("Authentication successful for: {}", user.getEmail());

        return LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .expiresIn(jwtExpiration / 1000) // Convert to seconds
                .userId(user.getId())
                .email(user.getEmail())
                .build();
    }

    /**
     * Validate JWT token and return token information
     */
    public ValidateTokenResponse validateToken(String token) {
        log.debug("Validating token");

        try {
            if (!jwtUtil.validateToken(token)) {
                log.warn("Token validation failed");
                return ValidateTokenResponse.builder()
                        .valid(false)
                        .message("Invalid or expired token")
                        .build();
            }

            String email = jwtUtil.getEmailFromToken(token);
            String userId = jwtUtil.getUserIdFromToken(token);

            log.debug("Token validated for user: {}", email);

            return ValidateTokenResponse.builder()
                    .valid(true)
                    .email(email)
                    .userId(userId)
                    .message("Token is valid")
                    .build();

        } catch (Exception ex) {
            log.error("Error validating token", ex);
            return ValidateTokenResponse.builder()
                    .valid(false)
                    .message("Token validation error: " + ex.getMessage())
                    .build();
        }
    }

    /**
     * Create a demo user (for testing)
     */
    public void createDemoUser() {
        String email = "demo@pulseops.com";
        
        if (userRepository.existsByEmail(email)) {
            log.info("Demo user already exists");
            return;
        }

        User demoUser = User.builder()
                .email(email)
                .password("demo123") // Plain text for demo - NOT for production!
                .firstName("Demo")
                .lastName("User")
                .role(User.UserRole.USER)
                .active(true)
                .build();

        userRepository.save(demoUser);
        log.info("Demo user created: {}", email);
    }
}
