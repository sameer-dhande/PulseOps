package handler

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/pulseops/processor/internal/logger"
	"github.com/pulseops/processor/internal/service"
)

// Handler manages HTTP request handling
type Handler struct {
	log       *logger.Logger
	processor *service.ProcessorService
}

// NewHandler creates a new handler
func NewHandler(log *logger.Logger, processor *service.ProcessorService) *Handler {
	return &Handler{
		log:       log,
		processor: processor,
	}
}

// ProcessRequest handles POST /api/process requests
func (h *Handler) ProcessRequest(c *gin.Context) {
	// Extract correlation ID from header or context
	correlationID := c.GetString("correlation_id")
	if correlationID == "" {
		correlationID = c.GetHeader("X-Correlation-ID")
	}
	if correlationID == "" {
		correlationID = c.GetHeader("X-Trace-ID")
	}

	// Parse request body
	var req service.ProcessRequest
	if err := c.BindJSON(&req); err != nil {
		h.log.Warn("Failed to parse request body", map[string]interface{}{
			"correlationId": correlationID,
			"error":         err.Error(),
		})
		c.JSON(http.StatusBadRequest, gin.H{
			"error":          "Invalid request body",
			"correlationId":  correlationID,
		})
		return
	}

	h.log.Info("Received process request", map[string]interface{}{
		"correlationId": correlationID,
		"traceId":       req.TraceID,
	})

	// If no TraceID provided, use correlation ID
	if req.TraceID == "" {
		req.TraceID = correlationID
	}

	// Process the request
	response := h.processor.Process(&req, correlationID)

	// Return response
	c.JSON(http.StatusOK, response)
}

// Health returns service health status
func (h *Handler) Health(c *gin.Context) {
	correlationID := c.GetHeader("X-Correlation-ID")
	if correlationID == "" {
		correlationID = c.GetHeader("X-Trace-ID")
	}

	health := h.processor.Health()
	health["correlationId"] = correlationID

	c.JSON(http.StatusOK, health)
}

// Metrics returns service metrics (stub for future implementation)
func (h *Handler) Metrics(c *gin.Context) {
	correlationID := c.GetHeader("X-Correlation-ID")
	if correlationID == "" {
		correlationID = c.GetHeader("X-Trace-ID")
	}

	c.JSON(http.StatusOK, gin.H{
		"uptime":         time.Now().Unix(),
		"requests_total": 0, // Would be tracked in production
		"correlationId":  correlationID,
	})
}

// Status returns service readiness status
func (h *Handler) Status(c *gin.Context) {
	correlationID := c.GetHeader("X-Correlation-ID")
	if correlationID == "" {
		correlationID = c.GetHeader("X-Trace-ID")
	}

	c.JSON(http.StatusOK, gin.H{
		"status":        "ready",
		"service":       "go-processor",
		"version":       "1.0.0",
		"timestamp":     time.Now().Format(time.RFC3339),
		"correlationId": correlationID,
	})
}

// NotFound handles 404 responses
func (h *Handler) NotFound(c *gin.Context) {
	correlationID := c.GetHeader("X-Correlation-ID")
	if correlationID == "" {
		correlationID = c.GetHeader("X-Trace-ID")
	}

	h.log.Warn("Route not found", map[string]interface{}{
		"correlationId": correlationID,
		"method":        c.Request.Method,
		"path":          c.Request.URL.Path,
	})

	c.JSON(http.StatusNotFound, gin.H{
		"error":         "Route not found",
		"path":          c.Request.URL.Path,
		"correlationId": correlationID,
	})
}

// RequestLogger middleware logs incoming requests
func (h *Handler) RequestLogger(c *gin.Context) {
	correlationID := c.GetHeader("X-Correlation-ID")
	if correlationID == "" {
		correlationID = c.GetHeader("X-Trace-ID")
	}

	// Store correlation ID in context
	c.Set("correlation_id", correlationID)

	startTime := time.Now()

	h.log.Debug("Incoming request", map[string]interface{}{
		"correlationId": correlationID,
		"method":        c.Request.Method,
		"path":          c.Request.URL.Path,
		"clientIP":      c.ClientIP(),
	})

	// Process request
	c.Next()

	// Log response
	duration := time.Since(startTime)
	h.log.Debug("Outgoing response", map[string]interface{}{
		"correlationId": correlationID,
		"method":        c.Request.Method,
		"path":          c.Request.URL.Path,
		"status":        c.Writer.Status(),
		"duration":      duration.Milliseconds(),
	})
}

// ErrorHandler handles panics and errors
func (h *Handler) ErrorHandler(c *gin.Context) {
	defer func() {
		if err := recover(); err != nil {
			correlationID := c.GetHeader("X-Correlation-ID")
			if correlationID == "" {
				correlationID = c.GetHeader("X-Trace-ID")
			}

			h.log.Error("Panic recovered", map[string]interface{}{
				"correlationId": correlationID,
				"error":         err,
			})

			c.JSON(http.StatusInternalServerError, gin.H{
				"error":         "Internal server error",
				"correlationId": correlationID,
			})
		}
	}()
	c.Next()
}
