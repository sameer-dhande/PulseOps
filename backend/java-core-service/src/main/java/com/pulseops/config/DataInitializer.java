package com.pulseops.config;

import com.pulseops.auth.AuthService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * Initialize demo data on application startup
 */
@Slf4j
@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private AuthService authService;

    @Override
    public void run(String... args) throws Exception {
        log.info("Initializing PulseOps Core Service...");
        
        // Create demo users
        authService.createDemoUser();
        
        log.info("Initialization complete");
    }
}
