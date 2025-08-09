import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { WebhookEventsService, KycCompletedEvent, KycFailedEvent } from './webhook-events.service';
import { WebhookService } from './webhook.service';
import { WebhookEventType } from './enums/webhook-event-type.enum';

describe('WebhookEventsService', () => {
  let service: WebhookEventsService;
  let eventEmitter: EventEmitter2;
  let webhookService: WebhookService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhookEventsService,
        {
          provide: EventEmitter2,
          useValue: {
            emit: jest.fn(),
          },
        },
        {
          provide: WebhookService,
          useValue: {
            dispatchEvent: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<WebhookEventsService>(WebhookEventsService);
    eventEmitter = module.get<EventEmitter2>(EventEmitter2);
    webhookService = module.get<WebhookService>(WebhookService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('emitKycCompleted', () => {
    it('should emit kyc.completed event with payload', () => {
      const payload: KycCompletedEvent = {
        requestId: 'test-request-id',
        clientId: 'test-client-id',
        status: 'approved',
        result: { score: 0.95 },
      };

      service.emitKycCompleted(payload);

      expect(eventEmitter.emit).toHaveBeenCalledWith(WebhookEventType.KYC_COMPLETED, payload);
    });
  });

  describe('emitKycFailed', () => {
    it('should emit kyc.failed event with payload', () => {
      const payload: KycFailedEvent = {
        requestId: 'test-request-id',
        clientId: 'test-client-id',
        error: 'Document validation failed',
      };

      service.emitKycFailed(payload);

      expect(eventEmitter.emit).toHaveBeenCalledWith(WebhookEventType.KYC_FAILED, payload);
    });
  });

  describe('handleKycCompletedEvent', () => {
    it('should dispatch webhook event for kyc.completed', () => {
      const payload: KycCompletedEvent = {
        requestId: 'test-request-id',
        clientId: 'test-client-id',
        status: 'approved',
        result: { score: 0.95 },
      };

      service.handleKycCompletedEvent(payload);

      expect(webhookService.dispatchEvent).toHaveBeenCalledWith(
        WebhookEventType.KYC_COMPLETED,
        payload,
        'test-client-id',
      );
    });
  });

  describe('handleKycFailedEvent', () => {
    it('should dispatch webhook event for kyc.failed', () => {
      const payload: KycFailedEvent = {
        requestId: 'test-request-id',
        clientId: 'test-client-id',
        error: 'Document validation failed',
      };

      service.handleKycFailedEvent(payload);

      expect(webhookService.dispatchEvent).toHaveBeenCalledWith(
        WebhookEventType.KYC_FAILED,
        payload,
        'test-client-id',
      );
    });
  });
});