# Öğrenci: Eylül - 2021XXX
FROM golang:1.23-alpine AS builder

RUN apk add --no-cache git

WORKDIR /app

COPY go.mod ./
COPY *.go ./
COPY handlers/ ./handlers/
COPY middleware/ ./middleware/
COPY models/ ./models/
RUN go mod tidy

RUN CGO_ENABLED=0 GOOS=linux go build -o /campus-go ./main.go

FROM alpine:3.18

WORKDIR /app
COPY --from=builder /campus-go .

EXPOSE 8080

CMD ["./campus-go"]
