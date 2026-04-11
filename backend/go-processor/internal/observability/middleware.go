package observability

import (
	"time"

	"github.com/gin-gonic/gin"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/codes"
)

// HTTPMiddleware is a Gin middleware for tracing and metrics
func HTTPMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		startTime := time.Now()
		
		// Extract or create trace ID
		traceID := c.GetHeader("traceparent")
		if traceID == "" {
			traceID = c.GetHeader("X-Trace-ID")
		}
		
		// Extract or create correlation ID
		correlationID := c.GetHeader("X-Correlation-ID")
		if correlationID == "" {
			correlationID = c.GetHeader("traceparent")
		}

		// Start span for this request
		ctx, span := StartSpan(c.Request.Context(), 
			c.Request.Method+" "+c.Request.RequestURI,
			attribute.String("http.method", c.Request.Method),
			attribute.String("http.url", c.Request.RequestURI),
			attribute.String("http.scheme", c.Request.proto),
			attribute.String("trace.id", traceID),
			attribute.String("correlation.id", correlationID),
		)

		// Replace context
		c.Request = c.Request.WithContext(ctx)

		// Store in context for later use
		c.Set("traceID", traceID)
		c.Set("correlationID", correlationID)
		c.Set("startTime", startTime)
		c.Set("span", span)

		// Add to response headers
		c.Header("X-Trace-ID", traceID)
		c.Header("X-Correlation-ID", correlationID)

		// Process request
		c.Next()

		// Record metrics and finalize span
		duration := time.Since(startTime)
		durationSeconds := duration.Seconds()

		// Update span with response data
		span.SetAttributes(
			attribute.Int("http.status_code", c.Writer.Status()),
			attribute.Int64("http.response_content_length", int64(c.Writer.Size())),
		)

		// Check for errors
		if c.Writer.Status() >= 400 {
			span.SetStatus(codes.Error, "HTTP error")
		} else {
			span.SetStatus(codes.Ok, "")
		}

		span.End()

		// Record HTTP metrics
		RecordHTTPRequest(
			c.Request.Method,
			c.Request.RequestURI,
			c.Writer.Status(),
			durationSeconds,
			c.Request.ContentLength,
			int64(c.Writer.Size()),
		)
	}
}

// ErrorRecovery is a Gin middleware for error recovery and logging
func ErrorRecovery() gin.HandlerFunc {
	return gin.CustomRecovery(func(c *gin.Context, recovered interface{}) {
		span := c.MustGet("span")
		if span != nil {
			if s, ok := span.(interface{ RecordError(error) }); ok {
				// Record panic as error (simplified)
			}
		}
		c.AbortWithStatusJSON(500, gin.H{"error": "Internal server error"})
	})
}

// ExtractTraceContext extracts trace context from request headers
func ExtractTraceContext(c *gin.Context) (traceID, correlationID string) {
	traceID = c.GetHeader("X-Trace-ID")
	correlationID = c.GetHeader("X-Correlation-ID")
	
	if traceID == "" {
		if traceparent := c.GetHeader("traceparent"); traceparent != "" {
			traceID = traceparent
		}
	}
	
	if correlationID == "" {
		correlationID = traceID
	}
	
	return
}
