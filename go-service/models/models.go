// Öğrenci: Eylül - 2021XXX
package models

import "time"

// ProblemDetail represents RFC 7807 error response
type ProblemDetail struct {
	Type   string `json:"type"`
	Title  string `json:"title"`
	Status int    `json:"status"`
	Detail string `json:"detail"`
}

// TopEvent represents a popular event with participant count
type TopEvent struct {
	ID               int    `json:"id"`
	Title            string `json:"title"`
	Category         string `json:"category"`
	City             string `json:"city"`
	MaxParticipants  int    `json:"maxParticipants"`
	ParticipantCount int    `json:"participantCount"`
}

// CategoryStat represents event count per category
type CategoryStat struct {
	Category   string `json:"category"`
	EventCount int    `json:"eventCount"`
}

// WebhookPayload represents the incoming webhook data
type WebhookPayload struct {
	Type      string       `json:"type"`
	Data      WebhookEvent `json:"data"`
	Timestamp string       `json:"timestamp"`
}

// WebhookEvent represents the event data in a webhook
type WebhookEvent struct {
	ID              int       `json:"id"`
	Title           string    `json:"title"`
	Category        string    `json:"category"`
	City            string    `json:"city"`
	Date            time.Time `json:"date"`
	MaxParticipants int       `json:"maxParticipants"`
	OrganizerID     int       `json:"organizerId"`
}
