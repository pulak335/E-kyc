import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { WebhookService } from './webhook.service';
import { Webhook } from './entities/webhook.entity';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { WebhookEventType } from './enums/webhook-event-type.enum';
import axios from 'axios';

jest.mock('axios');

type MockRepository<T = any> = Partial<Record<keyof Repository<T>, jest.Mock>>;

describe('WebhookService', () => {
  let service: WebhookService;
  let webhookRepository: MockRepository<Webhook>;
  let configService: ConfigService;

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

  beforeEach(async () => {
    const mockWebhookRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      delete: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn(),
      })),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhookService,
        {
          provide: getRepositoryToken(Webhook),
          useValue: mockWebhookRepository,
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key, defaultValue) => defaultValue),
          },
        },
      ],
    }).compile();

    service = module.get<WebhookService>(WebhookService);
    webhookRepository = module.get<MockRepository<Webhook>>(getRepositoryToken(Webhook));
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a webhook with provided data', async () => {
      const createWebhookDto = {
        url: 'https://example.com/webhook',
        events: [WebhookEventType.KYC_COMPLETED, WebhookEventType.KYC_FAILED],
        secret: 'test-secret',
      };

      webhookRepository.create.mockReturnValue(mockWebhook);
      webhookRepository.save.mockResolvedValue(mockWebhook);

      const result = await service.create('test-client-id', createWebhookDto);

      expect(webhookRepository.create).toHaveBeenCalledWith({
        clientId: 'test-client-id',
        ...createWebhookDto,
      });
      expect(webhookRepository.save).toHaveBeenCalledWith(mockWebhook);
      expect(result).toEqual(mockWebhook);
    });

    it('should generate a secret if not provided', async () => {
      const createWebhookDto = {
        url: 'https://example.com/webhook',
        events: [WebhookEventType.KYC_COMPLETED, WebhookEventType.KYC_FAILED],
      };

      const webhookWithoutSecret = { ...mockWebhook, secret: undefined };
      webhookRepository.create.mockReturnValue(webhookWithoutSecret);
      webhookRepository.save.mockImplementation(webhook => Promise.resolve(webhook));

      const result = await service.create('test-client-id', createWebhookDto);

      expect(result.secret).toBeDefined();
      expect(result.secret.length).toBeGreaterThan(0);
    });
  });

  describe('findAll', () => {
    it('should return all webhooks for a client', async () => {
      webhookRepository.find.mockResolvedValue([mockWebhook]);

      const result = await service.findAll('test-client-id');

      expect(webhookRepository.find).toHaveBeenCalledWith({
        where: { clientId: 'test-client-id' },
      });
      expect(result).toEqual([mockWebhook]);
    });
  });

  describe('findOne', () => {
    it('should return a webhook if found', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);

      const result = await service.findOne('test-webhook-id', 'test-client-id');

      expect(webhookRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'test-webhook-id', clientId: 'test-client-id' },
      });
      expect(result).toEqual(mockWebhook);
    });

    it('should throw NotFoundException if webhook not found', async () => {
      webhookRepository.findOne.mockResolvedValue(null);

      await expect(
        service.findOne('non-existent-id', 'test-client-id'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update and return the webhook', async () => {
      const updateWebhookDto = {
        active: false,
      };

      const updatedWebhook = { ...mockWebhook, active: false };

      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      webhookRepository.save.mockResolvedValue(updatedWebhook);

      const result = await service.update('test-webhook-id', 'test-client-id', updateWebhookDto);

      expect(webhookRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'test-webhook-id', clientId: 'test-client-id' },
      });
      expect(webhookRepository.save).toHaveBeenCalledWith({
        ...mockWebhook,
        active: false,
      });
      expect(result).toEqual(updatedWebhook);
    });
  });

  describe('remove', () => {
    it('should delete the webhook', async () => {
      webhookRepository.delete.mockResolvedValue({ affected: 1 });

      await service.remove('test-webhook-id', 'test-client-id');

      expect(webhookRepository.delete).toHaveBeenCalledWith({
        id: 'test-webhook-id',
        clientId: 'test-client-id',
      });
    });

    it('should throw NotFoundException if webhook not found', async () => {
      webhookRepository.delete.mockResolvedValue({ affected: 0 });

      await expect(
        service.remove('non-existent-id', 'test-client-id'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('testWebhook', () => {
    it('should send a test webhook and return success', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      (axios.post as jest.Mock).mockResolvedValue({});

      const result = await service.testWebhook('test-webhook-id', 'test-client-id');

      expect(webhookRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'test-webhook-id', clientId: 'test-client-id' },
      });
      expect(axios.post).toHaveBeenCalled();
      expect(result.success).toBe(true);
    });

    it('should throw BadRequestException if webhook is inactive', async () => {
      const inactiveWebhook = { ...mockWebhook, active: false };
      webhookRepository.findOne.mockResolvedValue(inactiveWebhook);

      await expect(
        service.testWebhook('test-webhook-id', 'test-client-id'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should return failure if webhook request fails', async () => {
      webhookRepository.findOne.mockResolvedValue(mockWebhook);
      (axios.post as jest.Mock).mockRejectedValue(new Error('Connection failed'));

      const result = await service.testWebhook('test-webhook-id', 'test-client-id');

      expect(result.success).toBe(false);
      expect(result.message).toContain('Connection failed');
    });
  });

  describe('dispatchEvent', () => {
    it('should find and send webhooks for the event', async () => {
      const mockQueryBuilder = webhookRepository.createQueryBuilder();
      mockQueryBuilder.getMany.mockResolvedValue([mockWebhook]);
      
      // Mock the private method
      jest.spyOn(service as any, 'sendWebhookWithRetry').mockResolvedValue(undefined);

      await service.dispatchEvent(WebhookEventType.KYC_COMPLETED, { id: 'test-kyc-id' });

      expect(mockQueryBuilder.where).toHaveBeenCalledWith('webhook.active = :active', { active: true });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(':event = ANY(webhook.events)', { event: WebhookEventType.KYC_COMPLETED });
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
      expect((service as any).sendWebhookWithRetry).toHaveBeenCalled();
    });

    it('should filter by clientId if provided', async () => {
      const mockQueryBuilder = webhookRepository.createQueryBuilder();
      mockQueryBuilder.getMany.mockResolvedValue([mockWebhook]);
      
      // Mock the private method
      jest.spyOn(service as any, 'sendWebhookWithRetry').mockResolvedValue(undefined);

      await service.dispatchEvent(WebhookEventType.KYC_COMPLETED, { id: 'test-kyc-id' }, 'test-client-id');

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('webhook.clientId = :clientId', { clientId: 'test-client-id' });
    });
  });
});