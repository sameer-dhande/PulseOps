package com.pulseops;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.ComponentScan;

/**
 * PulseOps Core Service - Main entry point
 * 
 * Responsibilities:
 * - User Authentication & JWT Token Management
 * - API Log Ingestion & Storage
 * - Metric Aggregation
 * - Health & Observability
 */
@SpringBootApplication
@ComponentScan(basePackages = {"com.pulseops"})
public class CoreServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(CoreServiceApplication.class, args);
    }
}
