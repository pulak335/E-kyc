import { Test, TestingModule } from '@nestjs/testing';
import { WebhookController } from './webhook.controller';
import { WebhookService } from './webhook.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { WebhookEventType } from './enums/webhook-event-type.enum';

describe('WebhookController', () => {
  let controller: WebhookController;
  let service: WebhookService;

  const mockWebhook = {
    id: 'test-webhook-id',
    clientId: 'test-client-id',
    url: 'https://example.com/webhook',
    active: true,
    headers: {},
    events: [WebhookEventType.KYC_COMPLETED, WebhookEventType.KYC_FAILED],
    secret: 'test-secret',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockRequest = {
    user: {
      clientId: 'test-client-id',
      scopes: ['webhook:subscribe'],
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WebhookController],
      providers: [
        {
          provide: WebhookService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
            testWebhook: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<WebhookController>(WebhookController);
    service = module.get<WebhookService>(WebhookService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a webhook', async () => {
      const createWebhookDto = {
        url: 'https://example.com/webhook',
        events: [WebhookEventType.KYC_COMPLETED, WebhookEventType.KYC_FAILED],
        secret: 'test-secret',
      };

      jest.spyOn(service, 'create').mockResolvedValue(mockWebhook);

      const result = await controller.create(mockRequest, createWebhookDto);

      expect(service.create).toHaveBeenCalledWith('test-client-id', createWebhookDto);
      expect(result).toEqual(mockWebhook);
    });
  });

  describe('findAll', () => {
    it('should return all webhooks for the client', async () => {
      jest.spyOn(service, 'findAll').mockResolvedValue([mockWebhook]);

      const result = await controller.findAll(mockRequest);

      expect(service.findAll).toHaveBeenCalledWith('test-client-id');
      expect(result).toEqual([mockWebhook]);
    });
  });

  describe('findOne', () => {
    it('should return a webhook by id', async () => {
      jest.spyOn(service, 'findOne').mockResolvedValue(mockWebhook);

      const result = await controller.findOne('test-webhook-id', mockRequest);

      expect(service.findOne).toHaveBeenCalledWith('test-webhook-id', 'test-client-id');
      expect(result).toEqual(mockWebhook);
    });

    it('should throw NotFoundException if webhook not found', async () => {
      jest.spyOn(service, 'findOne').mockRejectedValue(new NotFoundException());

      await expect(controller.findOne('non-existent-id', mockRequest)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update a webhook', async () => {
      const updateWebhookDto = {
        active: false,
      };

      const updatedWebhook = { ...mockWebhook, active: false };
      jest.spyOn(service, 'update').mockResolvedValue(updatedWebhook);

      const result = await controller.update('test-webhook-id', mockRequest, updateWebhookDto);

      expect(service.update).toHaveBeenCalledWith(
        'test-webhook-id',
        'test-client-id',
        updateWebhookDto,
      );
      expect(result).toEqual(updatedWebhook);
    });
  });

  describe('remove', () => {
    it('should remove a webhook', async () => {
      jest.spyOn(service, 'remove').mockResolvedValue(undefined);

      await controller.remove('test-webhook-id', mockRequest);

      expect(service.remove).toHaveBeenCalledWith('test-webhook-id', 'test-client-id');
    });
  });

  describe('testWebhook', () => {
    it('should test a webhook and return success result', async () => {
      const testResult = { success: true, message: 'Test webhook sent successfully' };
      jest.spyOn(service, 'testWebhook').mockResolvedValue(testResult);

      const result = await controller.testWebhook('test-webhook-id', mockRequest);

      expect(service.testWebhook).toHaveBeenCalledWith('test-webhook-id', 'test-client-id');
      expect(result).toEqual(testResult);
    });

    it('should return failure result if test fails', async () => {
      const testResult = {
        success: false,
        message: 'Failed to send test webhook: Connection refused',
      };
      jest.spyOn(service, 'testWebhook').mockResolvedValue(testResult);

      const result = await controller.testWebhook('test-webhook-id', mockRequest);

      expect(result).toEqual(testResult);
    });

    it('should throw BadRequestException if webhook is inactive', async () => {
      jest.spyOn(service, 'testWebhook').mockRejectedValue(new BadRequestException());

      await expect(controller.testWebhook('test-webhook-id', mockRequest)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});