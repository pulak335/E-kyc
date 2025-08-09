import { Injectable } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { WebhookService } from './webhook.service';
import { WebhookEventType } from './enums/webhook-event-type.enum';

// Define event payload interfaces
export interface KycCompletedEvent {
  requestId: string;
  clientId: string;
  status: string;
  result: any;
}

export interface KycFailedEvent {
  requestId: string;
  clientId: string;
  error: string;
}

@Injectable()
export class WebhookEventsService {
  constructor(
    private eventEmitter: EventEmitter2,
    private webhookService: WebhookService,
  ) {}

  // Method to emit KYC completed event
  emitKycCompleted(payload: KycCompletedEvent): void {
    this.eventEmitter.emit(WebhookEventType.KYC_COMPLETED, payload);
  }

  // Method to emit KYC failed event
  emitKycFailed(payload: KycFailedEvent): void {
    this.eventEmitter.emit(WebhookEventType.KYC_FAILED, payload);
  }

  // Listen for KYC completed events and dispatch webhooks
  @OnEvent(WebhookEventType.KYC_COMPLETED)
  handleKycCompletedEvent(payload: KycCompletedEvent): void {
    this.webhookService.dispatchEvent(WebhookEventType.KYC_COMPLETED, payload, payload.clientId);
  }

  // Listen for KYC failed events and dispatch webhooks
  @OnEvent(WebhookEventType.KYC_FAILED)
  handleKycFailedEvent(payload: KycFailedEvent): void {
    this.webhookService.dispatchEvent(WebhookEventType.KYC_FAILED, payload, payload.clientId);
  }
}