// Öğrenci: Eylül - 2021XXX
package middleware

import (
	"net/http"

	"campus-connect-go/models"

	"github.com/gin-gonic/gin"
)

// APIKeyAuth validates the X-API-Key header
func APIKeyAuth(validAPIKey string) gin.HandlerFunc {
	return func(c *gin.Context) {
		apiKey := c.GetHeader("X-API-Key")

		if apiKey == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, models.ProblemDetail{
				Type:   "https://httpstatuses.com/401",
				Title:  "Unauthorized",
				Status: http.StatusUnauthorized,
				Detail: "X-API-Key header is required",
			})
			return
		}

		if apiKey != validAPIKey {
			c.AbortWithStatusJSON(http.StatusForbidden, models.ProblemDetail{
				Type:   "https://httpstatuses.com/403",
				Title:  "Forbidden",
				Status: http.StatusForbidden,
				Detail: "Invalid API key",
			})
			return
		}

		c.Next()
	}
}
