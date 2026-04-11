package com.pulseops.auth;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for token validation request
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ValidateTokenRequest {
    private String token;
}
