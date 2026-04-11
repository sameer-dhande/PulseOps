package main

import (
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/pulseops/processor/internal/config"
	"github.com/pulseops/processor/internal/handler"
	"github.com/pulseops/processor/internal/logger"
	"github.com/pulseops/processor/internal/service"
)

func main() {
	// Load configuration
	cfg := config.LoadConfig()

	// Set Gin mode
	if cfg.Environment == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	// Initialize logger
	logLevel := logger.INFO
	if cfg.LogLevel == "debug" {
		logLevel = logger.DEBUG
	}
	log := logger.NewLogger(logLevel)

	log.Info("Starting Go Processor Service", map[string]interface{}{
		"port":        cfg.Port,
		"environment": cfg.Environment,
		"version":     "1.0.0",
	})

	// Initialize services
	processor := service.NewProcessorService(log, cfg)

	// Initialize handler
	h := handler.NewHandler(log, processor)

	// Create Gin engine
	engine := gin.New()

	// Apply middleware
	engine.Use(h.ErrorHandler)
	engine.Use(h.RequestLogger)

	// Enable CORS
	engine.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With, X-Correlation-ID, X-Trace-ID")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	})

	// Register routes
	registerRoutes(engine, h)

	// Start server
	addr := fmt.Sprintf(":%d", cfg.Port)
	server := &http.Server{
		Addr:    addr,
		Handler: engine,
	}

	// Start server in a goroutine
	go func() {
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Error("Server error", map[string]interface{}{
				"error": err.Error(),
			})
		}
	}()

	log.Info("Server listening", map[string]interface{}{
		"address": addr,
	})

	// Wait for interrupt signal
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Info("Shutting down server", map[string]interface{}{})

	// Graceful shutdown
	if err := server.Close(); err != nil {
		log.Error("Server close error", map[string]interface{}{
			"error": err.Error(),
		})
	}

	log.Info("Server stopped", map[string]interface{}{})
}

// registerRoutes registers all API routes
func registerRoutes(engine *gin.Engine, h *handler.Handler) {
	// Health check (no prefix)
	engine.GET("/health", h.Health)

	// API v1 routes
	api := engine.Group("/api")
	{
		// Process endpoint
		api.POST("/process", h.ProcessRequest)

		// Health check with prefix
		api.GET("/health", h.Health)

		// Metrics endpoint (future implementation)
		api.GET("/metrics", h.Metrics)

		// Status endpoint
		api.GET("/status", h.Status)
	}

	// 404 handler
	engine.NoRoute(h.NotFound)
}
