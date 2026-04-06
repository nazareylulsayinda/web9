// Öğrenci: Eylül - 2021XXX
package handlers

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"time"

	"campus-connect-go/models"

	"github.com/gin-gonic/gin"
)

// WebhookHandler handles incoming webhook notifications
type WebhookHandler struct {
	secret string
}

// NewWebhookHandler creates a new webhook handler
func NewWebhookHandler(secret string) *WebhookHandler {
	return &WebhookHandler{secret: secret}
}

// HandleEventWebhook processes event webhook notifications from NestJS
func (h *WebhookHandler) HandleEventWebhook(c *gin.Context) {
	// Read body
	body, err := io.ReadAll(c.Request.Body)
	if err != nil {
		c.JSON(http.StatusBadRequest, models.ProblemDetail{
			Type:   "https://httpstatuses.com/400",
			Title:  "Bad Request",
			Status: http.StatusBadRequest,
			Detail: "Failed to read request body",
		})
		return
	}

	// Verify signature
	signature := c.GetHeader("X-Webhook-Signature")
	if signature == "" {
		c.JSON(http.StatusUnauthorized, models.ProblemDetail{
			Type:   "https://httpstatuses.com/401",
			Title:  "Unauthorized",
			Status: http.StatusUnauthorized,
			Detail: "X-Webhook-Signature header is required",
		})
		return
	}

	// Compute expected signature
	mac := hmac.New(sha256.New, []byte(h.secret))
	mac.Write(body)
	expectedSignature := hex.EncodeToString(mac.Sum(nil))

	if !hmac.Equal([]byte(signature), []byte(expectedSignature)) {
		c.JSON(http.StatusForbidden, models.ProblemDetail{
			Type:   "https://httpstatuses.com/403",
			Title:  "Forbidden",
			Status: http.StatusForbidden,
			Detail: "Invalid webhook signature",
		})
		return
	}

	// Parse payload
	var payload models.WebhookPayload
	if err := json.Unmarshal(body, &payload); err != nil {
		c.JSON(http.StatusBadRequest, models.ProblemDetail{
			Type:   "https://httpstatuses.com/400",
			Title:  "Bad Request",
			Status: http.StatusBadRequest,
			Detail: "Invalid JSON payload",
		})
		return
	}

	// Log the webhook
	log.Printf("📩 ═══════════════════════════════════════════════")
	log.Printf("📩 WEBHOOK RECEIVED")
	log.Printf("📩 Type: %s", payload.Type)
	log.Printf("📩 Event ID: %d", payload.Data.ID)
	log.Printf("📩 Title: %s", payload.Data.Title)
	log.Printf("📩 Category: %s", payload.Data.Category)
	log.Printf("📩 City: %s", payload.Data.City)
	log.Printf("📩 Max Participants: %d", payload.Data.MaxParticipants)
	log.Printf("📩 Timestamp: %s", payload.Timestamp)
	log.Printf("📩 Received at: %s", time.Now().Format(time.RFC3339))
	log.Printf("📩 Signature: VALID ✅")
	log.Printf("📩 ═══════════════════════════════════════════════")

	c.JSON(http.StatusOK, gin.H{
		"message":   "Webhook received successfully",
		"eventId":   payload.Data.ID,
		"eventType": payload.Type,
		"received":  fmt.Sprintf("%s", time.Now().Format(time.RFC3339)),
	})
}
