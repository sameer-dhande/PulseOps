package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"time"
)

type HealthResponse struct {
	Status    string    `json:"status"`
	Service   string    `json:"service"`
	Timestamp time.Time `json:"timestamp"`
	Uptime    float64   `json:"uptime"`
}

type StatusResponse struct {
	Service string `json:"service"`
	Version string `json:"version"`
	Status  string `json:"status"`
}

var startTime = time.Now()

func healthHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	
	response := HealthResponse{
		Status:    "healthy",
		Service:   "go-processor",
		Timestamp: time.Now(),
		Uptime:    time.Since(startTime).Seconds(),
	}
	
	json.NewEncoder(w).Encode(response)
}

func statusHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	
	response := StatusResponse{
		Service: "PulseOps Go Processor",
		Version: "1.0.0",
		Status:  "running",
	}
	
	json.NewEncoder(w).Encode(response)
}

func rootHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	
	response := map[string]interface{}{
		"service": "PulseOps Go Processor",
		"version": "1.0.0",
		"status":  "operational",
		"endpoints": []string{
			"/api/health",
			"/api/status",
		},
	}
	
	json.NewEncoder(w).Encode(response)
}

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}

	http.HandleFunc("/", rootHandler)
	http.HandleFunc("/api/health", healthHandler)
	http.HandleFunc("/api/status", statusHandler)

	addr := fmt.Sprintf("0.0.0.0:%s", port)
	log.Printf("✅ Go Processor running on http://%s", addr)
	log.Printf("✅ Health check: http://localhost:%s/api/health", port)
	
	if err := http.ListenAndServe(addr, nil); err != nil {
		log.Fatal(err)
	}
}

// Made with Bob
