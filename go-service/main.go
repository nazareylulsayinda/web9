// Öğrenci: Eylül - 2021XXX
package main

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"campus-connect-go/handlers"
	"campus-connect-go/middleware"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

func main() {
	// Database connection
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://campus_user:campus_pass@localhost:5432/campus_connect?sslmode=disable"
	}

	apiKey := os.Getenv("API_KEY")
	if apiKey == "" {
		apiKey = "campus-go-api-key-2024"
	}

	webhookSecret := os.Getenv("WEBHOOK_SECRET")
	if webhookSecret == "" {
		webhookSecret = "webhook-shared-secret-key"
	}

	// Wait for database to be ready
	var pool *pgxpool.Pool
	var err error
	for i := 0; i < 30; i++ {
		pool, err = pgxpool.New(context.Background(), dbURL)
		if err == nil {
			err = pool.Ping(context.Background())
			if err == nil {
				break
			}
		}
		log.Printf("⏳ Waiting for database... attempt %d/30", i+1)
		time.Sleep(2 * time.Second)
	}

	if err != nil {
		log.Fatalf("❌ Unable to connect to database: %v", err)
	}
	defer pool.Close()
	log.Println("✅ Connected to PostgreSQL database")

	// Setup Gin
	r := gin.Default()

	// Health check (no middleware)
	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status":  "ok",
			"service": "campus-connect-go",
			"time":    time.Now().Format(time.RFC3339),
		})
	})

	// Webhook endpoint (uses webhook secret, not API key)
	webhookHandler := handlers.NewWebhookHandler(webhookSecret)
	r.POST("/webhook/event", webhookHandler.HandleEventWebhook)

	// Analytics endpoints (protected by API key + rate limiter)
	analyticsGroup := r.Group("/analytics")
	analyticsGroup.Use(middleware.APIKeyAuth(apiKey))
	analyticsGroup.Use(middleware.RateLimiter(60, time.Minute))
	{
		analyticsHandler := handlers.NewAnalyticsHandler(pool)
		analyticsGroup.GET("/top-events", analyticsHandler.GetTopEvents)
		analyticsGroup.GET("/category-stats", analyticsHandler.GetCategoryStats)
	}

	// Start server
	srv := &http.Server{
		Addr:    ":8080",
		Handler: r,
	}

	go func() {
		fmt.Println("🚀 Go CampusConnect Analytics running on http://localhost:8080")
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("❌ Server failed: %v", err)
		}
	}()

	// Graceful shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Println("🛑 Shutting down server...")

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Fatalf("❌ Server forced to shutdown: %v", err)
	}
	log.Println("✅ Server exiting")
}
