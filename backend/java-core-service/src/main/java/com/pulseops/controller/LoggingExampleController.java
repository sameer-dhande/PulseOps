package com.pulseops.controller;

import com.pulseops.service.KafkaProducerService;
import com.pulseops.service.KafkaProducerService.LogMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/**
 * Example: API Controller with Kafka Log Publishing
 * Shows how to integrate KafkaProducerService into REST endpoints
 */
@Slf4j
@RestController
@RequestMapping("/api/example")
public class LoggingExampleController {

    @Autowired
    private KafkaProducerService kafkaProducerService;

    /**
     * Example endpoint that publishes logs to Kafka
     */
    @GetMapping("/process")
    public ResponseEntity<?> exampleProcess(
            @RequestHeader(value = "X-Trace-ID", required = false) String traceId,
            @RequestHeader(value = "X-Span-ID", required = false) String spanId) {

        long startTime = System.currentTimeMillis();
        String finalTraceId = traceId != null ? traceId : UUID.randomUUID().toString();
        String finalSpanId = spanId != null ? spanId : UUID.randomUUID().toString();

        try {
            // Simulate processing
            Thread.sleep(100);

            // Create a structured log entry
            LogMessage logMessage = new LogMessage();
            logMessage.setTraceId(finalTraceId);
            logMessage.setSpanId(finalSpanId);
            logMessage.setLogLevel("INFO");
            logMessage.setEndpoint("/api/example/process");
            logMessage.setMethod("GET");
            logMessage.setStatusCode(200);
            logMessage.setResponseTimeMs(System.currentTimeMillis() - startTime);
            logMessage.setMessage("Example process completed successfully");

            // Publish to Kafka (non-blocking)
            kafkaProducerService.publishLog(logMessage);

            return ResponseEntity.ok().body(new Object() {
                public final String status = "success";
                public final String traceId = finalTraceId;
                public final String message = "Process completed";
            });

        } catch (Exception e) {
            long responseTime = System.currentTimeMillis() - startTime;

            // Create error log
            LogMessage errorLog = new LogMessage();
            errorLog.setTraceId(finalTraceId);
            errorLog.setSpanId(finalSpanId);
            errorLog.setLogLevel("ERROR");
            errorLog.setEndpoint("/api/example/process");
            errorLog.setMethod("GET");
            errorLog.setStatusCode(500);
            errorLog.setResponseTimeMs(responseTime);
            errorLog.setError(e.getMessage());
            errorLog.setMessage("Process failed with exception");

            // Publish error to Kafka
            kafkaProducerService.publishLog(errorLog);

            log.error("Process failed", e);
            return ResponseEntity.status(500).build();
        }
    }

    /**
     * Example POST endpoint with request body logging
     */
    @PostMapping("/validate")
    public ResponseEntity<?> exampleValidate(
            @RequestBody Map<String, Object> request,
            @RequestHeader(value = "X-Trace-ID", required = false) String traceId) {

        long startTime = System.currentTimeMillis();
        String finalTraceId = traceId != null ? traceId : UUID.randomUUID().toString();

        try {
            // Validate request
            if (request == null || request.isEmpty()) {
                throw new IllegalArgumentException("Request body is empty");
            }

            // Create success log with custom fields
            LogMessage logMessage = new LogMessage();
            logMessage.setTraceId(finalTraceId);
            logMessage.setLogLevel("INFO");
            logMessage.setEndpoint("/api/example/validate");
            logMessage.setMethod("POST");
            logMessage.setStatusCode(200);
            logMessage.setResponseTimeMs(System.currentTimeMillis() - startTime);
            logMessage.setMessage("Validation passed");
            logMessage.setRequestSizeBytes(request.toString().length());
            logMessage.setResponseSizeBytes(100);

            // Custom fields
            logMessage.getCustomFields().put("validated_fields", request.keySet().size());
            logMessage.getCustomFields().put("request_keys", request.keySet());

            kafkaProducerService.publishLog(logMessage);

            return ResponseEntity.ok().body(new Object() {
                public final String status = "valid";
                public final int fieldCount = request.size();
            });

        } catch (Exception e) {
            LogMessage errorLog = new LogMessage();
            errorLog.setTraceId(finalTraceId);
            errorLog.setLogLevel("ERROR");
            errorLog.setEndpoint("/api/example/validate");
            errorLog.setMethod("POST");
            errorLog.setStatusCode(400);
            errorLog.setResponseTimeMs(System.currentTimeMillis() - startTime);
            errorLog.setError(e.getMessage());

            kafkaProducerService.publishLog(errorLog);
            return ResponseEntity.badRequest().build();
        }
    }
}

// Import for Map
import java.util.Map;
