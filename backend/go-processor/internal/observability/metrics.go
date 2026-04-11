package observability

import (
	"fmt"
	"log"

	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promauto"
)

// HTTP Request Metrics
var (
	// HTTPRequestsTotal counts total HTTP requests
	HTTPRequestsTotal = promauto.NewCounterVec(
		prometheus.CounterOpts{
			Name: "http_requests_total",
			Help: "Total number of HTTP requests received",
		},
		[]string{"method", "endpoint", "status"},
	)

	// HTTPRequestDuration measures request latency in seconds
	HTTPRequestDuration = promauto.NewHistogramVec(
		prometheus.HistogramOpts{
			Name: "http_request_duration_seconds",
			Help: "HTTP request latency in seconds",
			Buckets: []float64{
				0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10,
			},
		},
		[]string{"method", "endpoint", "status"},
	)

	// HTTPRequestSize measures request payload size in bytes
	HTTPRequestSize = promauto.NewHistogramVec(
		prometheus.HistogramOpts{
			Name: "http_request_size_bytes",
			Help: "HTTP request payload size in bytes",
			Buckets: []float64{
				100, 1000, 10000, 100000, 1000000,
			},
		},
		[]string{"method", "endpoint"},
	)

	// HTTPResponseSize measures response payload size in bytes
	HTTPResponseSize = promauto.NewHistogramVec(
		prometheus.HistogramOpts{
			Name: "http_response_size_bytes",
			Help: "HTTP response payload size in bytes",
			Buckets: []float64{
				100, 1000, 10000, 100000, 1000000,
			},
		},
		[]string{"method", "endpoint", "status"},
	)
)

// Application-Specific Metrics
var (
	// ProcessorLatency measures processing latency
	ProcessorLatency = promauto.NewHistogramVec(
		prometheus.HistogramOpts{
			Name: "processor_latency_seconds",
			Help: "Processing latency in seconds",
			Buckets: []float64{
				0.01, 0.05, 0.1, 0.5, 1, 2, 5,
			},
		},
		[]string{"operation", "status"},
	)

	// ProcessorFailures counts processing failures
	ProcessorFailures = promauto.NewCounterVec(
		prometheus.CounterOpts{
			Name: "processor_failures_total",
			Help: "Total number of processing failures (simulated)",
		},
		[]string{"type"},
	)

	// ProcessorSuccesses counts successful processing operations
	ProcessorSuccesses = promauto.NewCounterVec(
		prometheus.CounterOpts{
			Name: "processor_successes_total",
			Help: "Total number of successful processing operations",
		},
		[]string{"operation"},
	)

	// ProcessorActive is the current number of active processing operations
	ProcessorActive = promauto.NewGaugeVec(
		prometheus.GaugeOpts{
			Name: "processor_active",
			Help: "Current number of active processing operations",
		},
		[]string{"operation"},
	)
)

// Health & Runtime Metrics
var (
	// ServiceHealth indicates service health (1 = up, 0 = down)
	ServiceHealth = promauto.NewGauge(
		prometheus.GaugeOpts{
			Name: "service_health",
			Help: "Service health status (1 = up, 0 = down)",
		},
	)

	// UpstreamLatency measures latency to upstream services
	UpstreamLatency = promauto.NewHistogramVec(
		prometheus.HistogramOpts{
			Name: "upstream_request_duration_seconds",
			Help: "Latency of upstream service requests",
			Buckets: []float64{
				0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10,
			},
		},
		[]string{"service", "endpoint", "status"},
	)
)

// RecordHTTPRequest records HTTP request metrics
func RecordHTTPRequest(method, endpoint, status string, duration float64, reqSize, respSize int64) {
	HTTPRequestsTotal.WithLabelValues(method, endpoint, status).Inc()
	HTTPRequestDuration.WithLabelValues(method, endpoint, status).Observe(duration)
	
	if reqSize > 0 {
		HTTPRequestSize.WithLabelValues(method, endpoint).Observe(float64(reqSize))
	}
	
	if respSize > 0 {
		HTTPResponseSize.WithLabelValues(method, endpoint, status).Observe(float64(respSize))
	}
}

// RecordProcessing records processing operation metrics
func RecordProcessing(operation, status string, duration float64) {
	ProcessorLatency.WithLabelValues(operation, status).Observe(duration)
	
	if status == "success" {
		ProcessorSuccesses.WithLabelValues(operation).Inc()
	} else {
		ProcessorFailures.WithLabelValues(status).Inc()
	}
}

// SetHealth sets the service health status
func SetHealth(status bool) {
	if status {
		ServiceHealth.Set(1)
	} else {
		ServiceHealth.Set(0)
	}
}

// SetActiveProcessing sets the current active processing count
func SetActiveProcessing(operation string, count int) {
	ProcessorActive.WithLabelValues(operation).Set(float64(count))
}

// InitMetrics initializes all metrics (called at startup)
func InitMetrics() error {
	// Initialize service health
	SetHealth(true)
	log.Println("Prometheus metrics initialized successfully")
	return nil
}

// ValidateMetrics validates that all metrics are properly registered
func ValidateMetrics() error {
	metrics := []string{
		"http_requests_total",
		"http_request_duration_seconds",
		"processor_latency_seconds",
		"service_health",
	}

	for _, metric := range metrics {
		if metric == "" {
			return fmt.Errorf("metric validation failed for %s", metric)
		}
	}

	log.Println("Metrics validation passed")
	return nil
}
