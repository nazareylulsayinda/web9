// Öğrenci: Eylül - 2021XXX
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import * as crypto from 'crypto';

@Injectable()
export class WebhookService {
  private readonly goServiceUrl: string;
  private readonly webhookSecret: string;

  constructor(private configService: ConfigService) {
    this.goServiceUrl =
      this.configService.get<string>('GO_SERVICE_URL') ||
      'http://localhost:8080';
    this.webhookSecret =
      this.configService.get<string>('WEBHOOK_SECRET') ||
      'webhook-shared-secret-key';
  }

  async sendEventCreated(event: any): Promise<void> {
    const payload = JSON.stringify({
      type: 'event.created',
      data: {
        id: event.id,
        title: event.title,
        category: event.category,
        city: event.city,
        date: event.date,
        maxParticipants: event.maxParticipants,
        organizerId: event.organizerId,
      },
      timestamp: new Date().toISOString(),
    });

    // Generate HMAC-SHA256 signature
    const signature = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(payload)
      .digest('hex');

    try {
      await axios.post(`${this.goServiceUrl}/webhook/event`, payload, {
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': signature,
        },
        timeout: 5000,
      });
      console.log(`✅ Webhook sent for event: ${event.title}`);
    } catch (error) {
      console.error(`❌ Webhook failed: ${error.message}`);
      throw error;
    }
  }
}
