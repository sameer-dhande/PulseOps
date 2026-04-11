package handler

import (
	"fmt"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/pulseops/processor/internal/service"
)

/**
 * Example: Go Handler with Kafka Log Publishing
 * Shows how to integrate kafkaProducer into Gin route handlers
 */

// ExampleHandlerService holds dependencies for example handlers
type ExampleHandlerService struct {
	kafkaProducer *service.KafkaProducerService
	logger        *log.Logger
}

// NewExampleHandlerService creates a new example handler service
func NewExampleHandlerService(kafkaProducer *service.KafkaProducerService, logger *log.Logger) *ExampleHandlerService {
	return &ExampleHandlerService{
		kafkaProducer: kafkaProducer,
		logger:        logger,
	}
}

// ProcessExampleHandler handles example process requests with Kafka logging
func (h *ExampleHandlerService) ProcessExampleHandler(c *gin.Context) {
	startTime := time.Now()

	// Extract or generate trace IDs
	traceID := c.GetString("trace_id")
	if traceID == "" {
		traceID = c.GetHeader("X-Trace-ID")
	}
	spanID := c.GetString("span_id")
	if spanID == "" {
		spanID = c.GetHeader("X-Span-ID")
	}

	// Simulate processing
	time.Sleep(100 * time.Millisecond)

	responseTime := time.Since(startTime).Milliseconds()

	// Create structured log
	logMsg := service.LogMessage{
		Timestamp:      time.Now().UTC().Format(time.RFC3339Nano),
		ServiceName:    "go-processor",
		LogLevel:       "INFO",
		TraceID:        traceID,
		SpanID:         spanID,
		Endpoint:       "/api/example/process",
		Method:         "POST",
		StatusCode:     200,
		ResponseTimeMs: responseTime,
		Message:        "Example process completed successfully",
	}

	// Publish to Kafka
	if err := h.kafkaProducer.PublishLog(logMsg); err != nil {
		h.logger.Printf("Error publishing log to Kafka: %v", err)
		// Don't fail the request if logging fails
	}

	c.JSON(http.StatusOK, gin.H{
		"status":   "success",
		"traceId":  traceID,
		"message":  "Process completed",
		"duration": responseTime,
	})
}

// ValidateExampleHandler handles validation requests with detailed logging
func (h *ExampleHandlerService) ValidateExampleHandler(c *gin.Context) {
	startTime := time.Now()
	traceID := c.GetHeader("X-Trace-ID")

	// Parse request
	var request map[string]interface{}
	if err := c.BindJSON(&request); err != nil {
		responseTime := time.Since(startTime).Milliseconds()

		// Log validation error
		errorLog := service.LogMessage{
			Timestamp:      time.Now().UTC().Format(time.RFC3339Nano),
			ServiceName:    "go-processor",
			LogLevel:       "WARN",
			TraceID:        traceID,
			Endpoint:       "/api/example/validate",
			Method:         "POST",
			StatusCode:     400,
			ResponseTimeMs: responseTime,
			Error:          err.Error(),
			Message:        "Request validation failed",
		}

		h.kafkaProducer.PublishLog(errorLog)

		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Invalid request format",
			"traceId": traceID,
		})
		return
	}

	responseTime := time.Since(startTime).Milliseconds()

	// Create success log with custom fields
	logMsg := service.LogMessage{
		Timestamp:      time.Now().UTC().Format(time.RFC3339Nano),
		ServiceName:    "go-processor",
		LogLevel:       "INFO",
		TraceID:        traceID,
		Endpoint:       "/api/example/validate",
		Method:         "POST",
		StatusCode:     200,
		ResponseTimeMs: responseTime,
		Message:        "Validation passed",
		RequestSizeBytes: len(fmt.Sprintf("%v", request)),
		ResponseSizeBytes: 100,
		CustomFields: map[string]interface{}{
			"validated_fields": len(request),
			"validation_type":  "json",
		},
	}

	h.kafkaProducer.PublishLog(logMsg)

	c.JSON(http.StatusOK, gin.H{
		"status":      "valid",
		"fieldCount":  len(request),
		"traceId":     traceID,
		"duration_ms": responseTime,
	})
}

// HealthCheckHandler handles health check with metric logging
func (h *ExampleHandlerService) HealthCheckHandler(c *gin.Context) {
	startTime := time.Now()
	traceID := c.GetHeader("X-Trace-ID")

	// Perform health checks
	checkTime := time.Since(startTime).Milliseconds()

	// Create metric
	metric := service.MetricMessage{
		Timestamp:   time.Now().UTC().Format(time.RFC3339Nano),
		ServiceName: "go-processor",
		MetricType:  "health_check_duration",
		MetricValue: float64(checkTime),
		Unit:        "milliseconds",
		Labels: map[string]string{
			"service":  "go-processor",
			"endpoint": "/health",
		},
	}

	h.kafkaProducer.PublishMetric(metric)

	c.JSON(http.StatusOK, gin.H{
		"status":    "up",
		"timestamp": time.Now().UTC(),
		"traceId":   traceID,
	})
}

// ErrorLogMiddleware logs errors that occur in route handlers
func (h *ExampleHandlerService) ErrorLogMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		startTime := time.Now()
		traceID := c.GetHeader("X-Trace-ID")

		// Continue processing
		c.Next()

		// Log if there were errors
		if len(c.Errors) > 0 {
			responseTime := time.Since(startTime).Milliseconds()

			for _, err := range c.Errors {
				errorLog := service.LogMessage{
					Timestamp:      time.Now().UTC().Format(time.RFC3339Nano),
					ServiceName:    "go-processor",
					LogLevel:       "ERROR",
					TraceID:        traceID,
					Endpoint:       c.Request.RequestURI,
					Method:         c.Request.Method,
					StatusCode:     c.Writer.Status(),
					ResponseTimeMs: responseTime,
					Error:          err.Error(),
					Message:        "Handler error occurred",
				}

				if publishErr := h.kafkaProducer.PublishLog(errorLog); publishErr != nil {
					h.logger.Printf("Failed to publish error log: %v", publishErr)
				}
			}
		}
	}
}

// RequestLoggingMiddleware logs all incoming requests
func (h *ExampleHandlerService) RequestLoggingMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		startTime := time.Now()
		traceID := c.GetHeader("X-Trace-ID")
		spanID := c.GetHeader("X-Span-ID")

		// Save into context for handlers to use
		c.Set("trace_id", traceID)
		c.Set("span_id", spanID)

		c.Next()

		responseTime := time.Since(startTime).Milliseconds()

		// Determine log level
		logLevel := "INFO"
		if c.Writer.Status() >= 500 {
			logLevel = "ERROR"
		} else if c.Writer.Status() >= 400 {
			logLevel = "WARN"
		}

		// Create structured log
		logMsg := service.LogMessage{
			Timestamp:      time.Now().UTC().Format(time.RFC3339Nano),
			ServiceName:    "go-processor",
			LogLevel:       logLevel,
			TraceID:        traceID,
			SpanID:         spanID,
			Endpoint:       c.Request.RequestURI,
			Method:         c.Request.Method,
			StatusCode:     c.Writer.Status(),
			ResponseTimeMs: responseTime,
			Message:        fmt.Sprintf("%s %s - %d", c.Request.Method, c.Request.RequestURI, c.Writer.Status()),
		}

		if err := h.kafkaProducer.PublishLog(logMsg); err != nil {
			h.logger.Printf("Error publishing request log: %v", err)
		}
	}
}

// Setup example routes with Kafka logging
// Usage in main.go:
//   handler := NewExampleHandlerService(kafkaProducer, logger)
//   exampleGroup := router.Group("/api/example")
//   exampleGroup.Use(handler.RequestLoggingMiddleware())
//   exampleGroup.Use(handler.ErrorLogMiddleware())
//   exampleGroup.POST("/process", handler.ProcessExampleHandler)
//   exampleGroup.POST("/validate", handler.ValidateExampleHandler)
//   router.GET("/health", handler.HealthCheckHandler)
