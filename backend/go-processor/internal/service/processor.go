package service

import (
	"fmt"
	"math/rand"
	"time"

	"github.com/pulseops/processor/internal/config"
	"github.com/pulseops/processor/internal/logger"
)

// ProcessRequest represents an incoming process request
type ProcessRequest struct {
	TraceID   string      `json:"traceId"`
	Timestamp string      `json:"timestamp"`
	Payload   interface{} `json:"payload"`
}

// ProcessResponse represents the response from processing
type ProcessResponse struct {
	Processed   bool   `json:"processed"`
	Latency     int64  `json:"latency"`
	TraceID     string `json:"traceId"`
	Timestamp   string `json:"timestamp"`
	Success     bool   `json:"success"`
	Error       string `json:"error,omitempty"`
	ServiceName string `json:"serviceName"`
}

// ProcessorService handles API processing logic
type ProcessorService struct {
	log    *logger.Logger
	config *config.Config
}

// NewProcessorService creates a new processor service
func NewProcessorService(log *logger.Logger, cfg *config.Config) *ProcessorService {
	return &ProcessorService{
		log:    log,
		config: cfg,
	}
}

// Process handles the main processing logic
func (ps *ProcessorService) Process(req *ProcessRequest, correlationID string) *ProcessResponse {
	startTime := time.Now()

	metadata := map[string]interface{}{
		"correlationId": correlationID,
		"traceId":       req.TraceID,
	}

	ps.log.Info("Processing request", metadata)

	// Simulate latency
	latency := ps.simulateLatency()
	time.Sleep(time.Duration(latency) * time.Millisecond)

	// Simulate potential failures
	if ps.shouldFail() {
		ps.log.Warn("Simulated failure occurred", map[string]interface{}{
			"correlationId": correlationID,
			"traceId":       req.TraceID,
			"latency":       time.Since(startTime).Milliseconds(),
		})

		return &ProcessResponse{
			Processed:   false,
			Latency:     time.Since(startTime).Milliseconds(),
			TraceID:     req.TraceID,
			Timestamp:   time.Now().Format(time.RFC3339),
			Success:     false,
			Error:       "Simulated processing failure",
			ServiceName: "go-processor",
		}
	}

	ps.log.Info("Processing successful", map[string]interface{}{
		"correlationId": correlationID,
		"traceId":       req.TraceID,
		"latency":       time.Since(startTime).Milliseconds(),
	})

	return &ProcessResponse{
		Processed:   true,
		Latency:     time.Since(startTime).Milliseconds(),
		TraceID:     req.TraceID,
		Timestamp:   time.Now().Format(time.RFC3339),
		Success:     true,
		ServiceName: "go-processor",
	}
}

// simulateLatency generates random latency between min and max
func (ps *ProcessorService) simulateLatency() int64 {
	minLatency := int64(ps.config.Failure.MinLatency)
	maxLatency := int64(ps.config.Failure.MaxLatency)
	latency := rand.Int63n(maxLatency-minLatency) + minLatency
	return latency
}

// shouldFail determines if this request should fail
func (ps *ProcessorService) shouldFail() bool {
	failureRate := ps.config.Failure.Rate

	if failureRate <= 0 {
		return false
	}

	if failureRate >= 100 {
		return true
	}

	return rand.Intn(100) < failureRate
}

// Health returns service health status
func (ps *ProcessorService) Health() map[string]interface{} {
	return map[string]interface{}{
		"status":  "UP",
		"service": "go-processor",
		"version": "1.0.0",
		"uptime":  time.Now().Unix(),
	}
}
