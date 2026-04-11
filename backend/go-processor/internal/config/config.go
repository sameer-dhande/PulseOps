package config

import (
	"os"
	"strconv"

	"github.com/joho/godotenv"
)

// Config holds application configuration
type Config struct {
	Port       int
	Environment string
	LogLevel   string
	Failure    FailureConfig
}

// FailureConfig holds failure simulation settings
type FailureConfig struct {
	Rate      int // Percentage of requests that fail (0-100)
	MinLatency int // Minimum latency in milliseconds
	MaxLatency int // Maximum latency in milliseconds
}

// LoadConfig loads configuration from environment variables
func LoadConfig() *Config {
	// Load .env file if it exists
	godotenv.Load()

	config := &Config{
		Port:        getEnvInt("PORT", 8081),
		Environment: getEnv("ENVIRONMENT", "development"),
		LogLevel:    getEnv("LOG_LEVEL", "info"),
		Failure: FailureConfig{
			Rate:       getEnvInt("FAILURE_RATE", 10),
			MinLatency: getEnvInt("MIN_LATENCY", 50),
			MaxLatency: getEnvInt("MAX_LATENCY", 300),
		},
	}

	return config
}

// getEnv returns environment variable with default value
func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}

// getEnvInt returns environment variable as integer with default value
func getEnvInt(key string, defaultValue int) int {
	valueStr := os.Getenv(key)
	if valueStr == "" {
		return defaultValue
	}
	value, err := strconv.Atoi(valueStr)
	if err != nil {
		return defaultValue
	}
	return value
}
