package service

import (
	"encoding/json"
	"fmt"
	"log"
	"os"
	"time"

	"github.com/confluentinc/confluent-kafka-go/v2/kafka"
)

// KafkaProducerService handles message publishing to Kafka topics
type KafkaProducerService struct {
	producer *kafka.Producer
	logger   *log.Logger
}

// LogMessage represents a structured log entry
type LogMessage struct {
	Timestamp      string                 `json:"timestamp"`
	ServiceName    string                 `json:"service_name"`
	ServiceVersion string                 `json:"service_version"`
	Environment    string                 `json:"environment"`
	LogLevel       string                 `json:"log_level"`
	TraceID        string                 `json:"trace_id"`
	SpanID         string                 `json:"span_id"`
	CorrelationID  string                 `json:"correlation_id"`
	RequestID      string                 `json:"request_id"`
	Endpoint       string                 `json:"endpoint"`
	Method         string                 `json:"method"`
	StatusCode     int                    `json:"status_code"`
	ResponseTimeMs int64                  `json:"response_time_ms"`
	RequestSize    int                    `json:"request_size_bytes"`
	ResponseSize   int                    `json:"response_size_bytes"`
	Message        string                 `json:"message"`
	Error          string                 `json:"error,omitempty"`
	UserID         string                 `json:"user_id,omitempty"`
	IPAddress      string                 `json:"ip_address,omitempty"`
	CustomFields   map[string]interface{} `json:"custom_fields,omitempty"`
}

// MetricMessage represents a service metric
type MetricMessage struct {
	Timestamp   string            `json:"timestamp"`
	ServiceName string            `json:"service_name"`
	MetricType  string            `json:"metric_type"`
	MetricValue float64           `json:"metric_value"`
	Unit        string            `json:"unit"`
	Labels      map[string]string `json:"labels,omitempty"`
}

// TraceEventMessage represents a distributed trace event
type TraceEventMessage struct {
	Timestamp   string `json:"timestamp"`
	TraceID     string `json:"trace_id"`
	SpanID      string `json:"span_id"`
	ServiceName string `json:"service_name"`
	Operation   string `json:"operation"`
	StartTime   string `json:"start_time"`
	EndTime     string `json:"end_time"`
	DurationMs  int64  `json:"duration_ms"`
	Status      string `json:"status"`
	Error       string `json:"error,omitempty"`
}

// NewKafkaProducerService creates and initializes a Kafka producer
func NewKafkaProducerService(logger *log.Logger) (*KafkaProducerService, error) {
	brokers := os.Getenv("KAFKA_BROKER")
	if brokers == "" {
		brokers = "kafka:9092"
	}

	config := kafka.ConfigMap{
		"bootstrap.servers":  brokers,
		"client.id":          "go-processor",
		"acks":               "all",
		"retries":            3,
		"compression.type":   "snappy",
		"linger.ms":          10,
		"batch.size":         32768,
		"request.timeout.ms": 10000,
		"socket.timeout.ms":  30000,
	}

	producer, err := kafka.NewProducer(&config)
	if err != nil {
		return nil, fmt.Errorf("failed to create Kafka producer: %w", err)
	}

	if logger == nil {
		logger = log.New(os.Stdout, "[KafkaProducer] ", log.LstdFlags)
	}

	logger.Println("Kafka producer initialized successfully")

	// Start delivery report channel consumer
	go consumeDeliveryReports(producer, logger)

	return &KafkaProducerService{
		producer: producer,
		logger:   logger,
	}, nil
}

// consumeDeliveryReports handles delivery confirmation messages
func consumeDeliveryReports(producer *kafka.Producer, logger *log.Logger) {
	for e := range producer.Events() {
		switch ev := e.(type) {
		case *kafka.Message:
			if ev.TopicPartition.Error != nil {
				logger.Printf("Delivery failed for message to %v: %v\n",
					ev.TopicPartition, ev.TopicPartition.Error)
			}
		case kafka.Error:
			logger.Printf("Error event: %v\n", ev)
		}
	}
}

// PublishLog sends a structured log to the api-logs topic
func (kp *KafkaProducerService) PublishLog(log LogMessage) error {
	if log.Timestamp == "" {
		log.Timestamp = time.Now().UTC().Format(time.RFC3339Nano)
	}
	if log.ServiceName == "" {
		log.ServiceName = "go-processor"
	}
	if log.ServiceVersion == "" {
		log.ServiceVersion = "1.0.0"
	}
	if log.Environment == "" {
		log.Environment = "development"
	}
	if log.LogLevel == "" {
		log.LogLevel = "INFO"
	}

	jsonBytes, err := json.Marshal(log)
	if err != nil {
		return fmt.Errorf("failed to marshal log: %w", err)
	}

	topic := "api-logs"
	traceID := log.TraceID
	if traceID == "" {
		traceID = "unknown"
	}

	msg := &kafka.Message{
		TopicPartition: kafka.TopicPartition{
			Topic:     &topic,
			Partition: kafka.PartitionAny,
		},
		Key:   []byte(traceID),
		Value: jsonBytes,
		Headers: []kafka.Header{
			{
				Key:   "service",
				Value: []byte("go-processor"),
			},
			{
				Key:   "version",
				Value: []byte("1.0.0"),
			},
		},
	}

	err = kp.producer.Produce(msg, nil)
	if err != nil {
		return fmt.Errorf("failed to produce message: %w", err)
	}

	kp.logger.Printf("Log published - Topic: %s, TraceID: %s, StatusCode: %d\n",
		topic, log.TraceID, log.StatusCode)

	return nil
}

// PublishMetric sends a metric to the service-metrics topic
func (kp *KafkaProducerService) PublishMetric(metric MetricMessage) error {
	if metric.Timestamp == "" {
		metric.Timestamp = time.Now().UTC().Format(time.RFC3339Nano)
	}
	if metric.ServiceName == "" {
		metric.ServiceName = "go-processor"
	}

	jsonBytes, err := json.Marshal(metric)
	if err != nil {
		return fmt.Errorf("failed to marshal metric: %w", err)
	}

	topic := "service-metrics"
	msg := &kafka.Message{
		TopicPartition: kafka.TopicPartition{
			Topic:     &topic,
			Partition: kafka.PartitionAny,
		},
		Key:   []byte(metric.MetricType),
		Value: jsonBytes,
	}

	err = kp.producer.Produce(msg, nil)
	if err != nil {
		return fmt.Errorf("failed to produce metric: %w", err)
	}

	kp.logger.Printf("Metric published - Topic: %s, Type: %s, Value: %.2f\n",
		topic, metric.MetricType, metric.MetricValue)

	return nil
}

// PublishTraceEvent sends a trace event to the trace-events topic
func (kp *KafkaProducerService) PublishTraceEvent(event TraceEventMessage) error {
	if event.Timestamp == "" {
		event.Timestamp = time.Now().UTC().Format(time.RFC3339Nano)
	}
	if event.ServiceName == "" {
		event.ServiceName = "go-processor"
	}

	jsonBytes, err := json.Marshal(event)
	if err != nil {
		return fmt.Errorf("failed to marshal trace event: %w", err)
	}

	topic := "trace-events"
	msg := &kafka.Message{
		TopicPartition: kafka.TopicPartition{
			Topic:     &topic,
			Partition: kafka.PartitionAny,
		},
		Key:   []byte(event.TraceID),
		Value: jsonBytes,
	}

	err = kp.producer.Produce(msg, nil)
	if err != nil {
		return fmt.Errorf("failed to produce trace event: %w", err)
	}

	kp.logger.Printf("Trace event published - Topic: %s, TraceID: %s, Duration: %dms\n",
		topic, event.TraceID, event.DurationMs)

	return nil
}

// PublishLogs sends multiple logs in a batch
func (kp *KafkaProducerService) PublishLogs(logs []LogMessage) error {
	for _, log := range logs {
		if err := kp.PublishLog(log); err != nil {
			kp.logger.Printf("Error publishing log in batch: %v\n", err)
			// Continue with next log instead of failing
		}
	}

	// Wait briefly for async sends to complete
	_ = kp.producer.Flush(100)
	kp.logger.Printf("Batch logs published - Count: %d\n", len(logs))

	return nil
}

// Close gracefully shuts down the producer
func (kp *KafkaProducerService) Close() error {
	if kp.producer != nil {
		// Wait for any in-flight messages
		remaining := kp.producer.Flush(5000)
		if remaining > 0 {
			kp.logger.Printf("Warning: %d messages remained in queue\n", remaining)
		}

		kp.producer.Close()
		kp.logger.Println("Kafka producer closed successfully")
	}
	return nil
}

// IsConnected checks if producer is ready
func (kp *KafkaProducerService) IsConnected() bool {
	return kp.producer != nil
}

// GetMetadata retrieves broker metadata
func (kp *KafkaProducerService) GetMetadata(topic string, timeout time.Duration) (*kafka.Metadata, error) {
	if kp.producer == nil {
		return nil, fmt.Errorf("producer not initialized")
	}

	metadata, err := kp.producer.GetMetadata(&topic, false, int(timeout.Milliseconds()))
	if err != nil {
		return nil, fmt.Errorf("failed to get metadata: %w", err)
	}

	return metadata, nil
}
