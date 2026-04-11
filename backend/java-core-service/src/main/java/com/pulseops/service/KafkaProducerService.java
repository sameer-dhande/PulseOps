package com.pulseops.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.producer.*;
import org.apache.kafka.common.serialization.StringSerializer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.annotation.PostConstruct;
import javax.annotation.PreDestroy;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Properties;
import java.util.UUID;

/**
 * Kafka Producer Service for PulseOps
 * Publishes structured logs to Kafka topics for centralized log aggregation
 */
@Slf4j
@Service
public class KafkaProducerService {

    private final ObjectMapper objectMapper;
    private KafkaProducer<String, String> producer;
    private final String serviceName = "java-core";

    @Value("${kafka.bootstrap-servers:kafka:9092}")
    private String bootstrapServers;

    public KafkaProducerService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @PostConstruct
    public void init() {
        this.producer = createProducer();
        log.info("Kafka Producer initialized for service: {}", serviceName);
    }

    private KafkaProducer<String, String> createProducer() {
        Properties props = new Properties();
        props.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, bootstrapServers);
        props.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class);
        props.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class);
        props.put(ProducerConfig.ACKS_CONFIG, "all");
        props.put(ProducerConfig.RETRIES_CONFIG, 3);
        props.put(ProducerConfig.COMPRESSION_TYPE_CONFIG, "snappy");
        props.put(ProducerConfig.LINGER_MS_CONFIG, 10);
        props.put(ProducerConfig.BATCH_SIZE_CONFIG, 32768);
        props.put(ProducerConfig.REQUEST_TIMEOUT_MS_CONFIG, 10000);

        return new KafkaProducer<>(props);
    }

    /**
     * Publish a structured log message to the api-logs topic
     */
    public void publishLog(LogMessage logMessage) {
        if (logMessage == null) {
            return;
        }

        try {
            // Set defaults
            if (logMessage.getTimestamp() == null) {
                logMessage.setTimestamp(Instant.now().toString());
            }
            if (logMessage.getServiceName() == null) {
                logMessage.setServiceName(serviceName);
            }
            if (logMessage.getTraceId() == null) {
                logMessage.setTraceId(UUID.randomUUID().toString());
            }

            String jsonMessage = objectMapper.writeValueAsString(logMessage);
            ProducerRecord<String, String> record = new ProducerRecord<>(
                "api-logs",
                logMessage.getTraceId(),
                jsonMessage
            );

            producer.send(record, (metadata, exception) -> {
                if (exception != null) {
                    log.error("Failed to publish log to Kafka: {}", exception.getMessage());
                } else {
                    log.debug("Log published - Partition: {}, Offset: {}",
                        metadata.partition(), metadata.offset());
                }
            });
        } catch (Exception e) {
            log.error("Error serializing or sending log message", e);
        }
    }

    /**
     * Publish a metric message to the service-metrics topic
     */
    public void publishMetric(MetricMessage metric) {
        if (metric == null) {
            return;
        }

        try {
            if (metric.getTimestamp() == null) {
                metric.setTimestamp(Instant.now().toString());
            }
            if (metric.getServiceName() == null) {
                metric.setServiceName(serviceName);
            }

            String jsonMessage = objectMapper.writeValueAsString(metric);
            ProducerRecord<String, String> record = new ProducerRecord<>(
                "service-metrics",
                metric.getServiceName(),
                jsonMessage
            );

            producer.send(record);
        } catch (Exception e) {
            log.error("Error publishing metric", e);
        }
    }

    /**
     * Publish a trace event to the trace-events topic
     */
    public void publishTraceEvent(TraceEventMessage event) {
        if (event == null) {
            return;
        }

        try {
            if (event.getTimestamp() == null) {
                event.setTimestamp(Instant.now().toString());
            }

            String jsonMessage = objectMapper.writeValueAsString(event);
            ProducerRecord<String, String> record = new ProducerRecord<>(
                "trace-events",
                event.getTraceId(),
                jsonMessage
            );

            producer.send(record);
        } catch (Exception e) {
            log.error("Error publishing trace event", e);
        }
    }

    @PreDestroy
    public void shutdown() {
        if (producer != null) {
            producer.flush();
            producer.close();
            log.info("Kafka Producer closed");
        }
    }

    // ========== Message DTOs ==========

    @Data
    public static class LogMessage {
        private String timestamp;
        private String serviceName;
        private String serviceVersion = "1.0.0";
        private String environment = "development";
        private String logLevel = "INFO";
        private String traceId;
        private String spanId;
        private String correlationId;
        private String requestId;
        private String endpoint;
        private String method;
        private Integer statusCode;
        private Long responseTimeMs;
        private Integer requestSizeBytes;
        private Integer responseSizeBytes;
        private String message;
        private String error;
        private String userId;
        private String ipAddress;
        private Map<String, Object> customFields = new HashMap<>();
    }

    @Data
    public static class MetricMessage {
        private String timestamp;
        private String serviceName;
        private String metricType;
        private Double metricValue;
        private String unit;
        private Map<String, String> labels = new HashMap<>();
    }

    @Data
    public static class TraceEventMessage {
        private String timestamp;
        private String traceId;
        private String spanId;
        private String serviceName;
        private String operation;
        private String startTime;
        private String endTime;
        private Long durationMs;
        private String status;
        private String error;
    }
}
