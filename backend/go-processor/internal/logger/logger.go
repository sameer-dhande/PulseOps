package logger

import (
	"encoding/json"
	"fmt"
	"log"
	"os"
	"time"
)

// LogLevel represents the log level
type LogLevel string

const (
	DEBUG LogLevel = "DEBUG"
	INFO  LogLevel = "INFO"
	WARN  LogLevel = "WARN"
	ERROR LogLevel = "ERROR"
)

// Logger handles structured logging
type Logger struct {
	level LogLevel
}

// LogEntry represents a structured log entry
type LogEntry struct {
	Timestamp   string                 `json:"timestamp"`
	Level       string                 `json:"level"`
	Message     string                 `json:"message"`
	Service     string                 `json:"service"`
	CorrelationID string                 `json:"correlationId,omitempty"`
	Metadata    map[string]interface{} `json:"metadata,omitempty"`
}

// NewLogger creates a new logger instance
func NewLogger(level LogLevel) *Logger {
	return &Logger{level: level}
}

// Debug logs a debug level message
func (l *Logger) Debug(message string, metadata map[string]interface{}) {
	if l.level == DEBUG {
		l.log(DEBUG, message, metadata)
	}
}

// Info logs an info level message
func (l *Logger) Info(message string, metadata map[string]interface{}) {
	l.log(INFO, message, metadata)
}

// Warn logs a warn level message
func (l *Logger) Warn(message string, metadata map[string]interface{}) {
	l.log(WARN, message, metadata)
}

// Error logs an error level message
func (l *Logger) Error(message string, metadata map[string]interface{}) {
	l.log(ERROR, message, metadata)
}

// log outputs a formatted log entry
func (l *Logger) log(level LogLevel, message string, metadata map[string]interface{}) {
	entry := LogEntry{
		Timestamp:   time.Now().Format("2006-01-02 15:04:05"),
		Level:       string(level),
		Message:     message,
		Service:     "go-processor",
		Metadata:    metadata,
	}

	// Extract correlation ID if present
	if corrID, ok := metadata["correlationId"]; ok {
		entry.CorrelationID = fmt.Sprintf("%v", corrID)
	}

	// Marshal to JSON
	jsonBytes, err := json.Marshal(entry)
	if err != nil {
		log.Printf("Error marshaling log entry: %v", err)
		return
	}

	// Output to stdout
	fmt.Fprintln(os.Stdout, string(jsonBytes))
}
