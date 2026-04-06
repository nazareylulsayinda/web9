// Öğrenci: Eylül - 2021XXX
package handlers

import (
	"context"
	"net/http"

	"campus-connect-go/models"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

// AnalyticsHandler handles analytics endpoints
type AnalyticsHandler struct {
	db *pgxpool.Pool
}

// NewAnalyticsHandler creates a new analytics handler
func NewAnalyticsHandler(db *pgxpool.Pool) *AnalyticsHandler {
	return &AnalyticsHandler{db: db}
}

// GetTopEvents returns the top 5 most popular events by participant count
func (h *AnalyticsHandler) GetTopEvents(c *gin.Context) {
	query := `
		SELECT
			e.id,
			e.title,
			e.category,
			e.city,
			e.max_participants,
			COUNT(ep.user_id) AS participant_count
		FROM events e
		LEFT JOIN event_participants ep ON e.id = ep.event_id
		GROUP BY e.id, e.title, e.category, e.city, e.max_participants
		ORDER BY participant_count DESC
		LIMIT 5
	`

	rows, err := h.db.Query(context.Background(), query)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ProblemDetail{
			Type:   "https://httpstatuses.com/500",
			Title:  "Internal Server Error",
			Status: http.StatusInternalServerError,
			Detail: "Failed to query top events: " + err.Error(),
		})
		return
	}
	defer rows.Close()

	var topEvents []models.TopEvent
	for rows.Next() {
		var event models.TopEvent
		err := rows.Scan(
			&event.ID,
			&event.Title,
			&event.Category,
			&event.City,
			&event.MaxParticipants,
			&event.ParticipantCount,
		)
		if err != nil {
			c.JSON(http.StatusInternalServerError, models.ProblemDetail{
				Type:   "https://httpstatuses.com/500",
				Title:  "Internal Server Error",
				Status: http.StatusInternalServerError,
				Detail: "Failed to scan event row: " + err.Error(),
			})
			return
		}
		topEvents = append(topEvents, event)
	}

	if topEvents == nil {
		topEvents = []models.TopEvent{}
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "En popüler 5 etkinlik",
		"data":    topEvents,
	})
}

// GetCategoryStats returns event count per category
func (h *AnalyticsHandler) GetCategoryStats(c *gin.Context) {
	query := `
		SELECT
			category,
			COUNT(*) AS event_count
		FROM events
		GROUP BY category
		ORDER BY event_count DESC
	`

	rows, err := h.db.Query(context.Background(), query)
	if err != nil {
		c.JSON(http.StatusInternalServerError, models.ProblemDetail{
			Type:   "https://httpstatuses.com/500",
			Title:  "Internal Server Error",
			Status: http.StatusInternalServerError,
			Detail: "Failed to query category stats: " + err.Error(),
		})
		return
	}
	defer rows.Close()

	var stats []models.CategoryStat
	for rows.Next() {
		var stat models.CategoryStat
		err := rows.Scan(&stat.Category, &stat.EventCount)
		if err != nil {
			c.JSON(http.StatusInternalServerError, models.ProblemDetail{
				Type:   "https://httpstatuses.com/500",
				Title:  "Internal Server Error",
				Status: http.StatusInternalServerError,
				Detail: "Failed to scan category row: " + err.Error(),
			})
			return
		}
		stats = append(stats, stat)
	}

	if stats == nil {
		stats = []models.CategoryStat{}
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Kategori bazlı etkinlik sayıları",
		"data":    stats,
	})
}
