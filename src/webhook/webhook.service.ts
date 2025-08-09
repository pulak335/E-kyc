import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Webhook } from './entities/webhook.entity';
import { CreateWebhookDto } from './dto/create-webhook.dto';
import { UpdateWebhookDto } from './dto/update-webhook.dto';
import { WebhookEventType } from './enums/webhook-event-type.enum';
import { WebhookEventPayload } from './interfaces/webhook-event.interface';
import * as crypto from 'crypto';
import axios from 'axios';

@Injectable()
export class WebhookService {
  constructor(
    @InjectRepository(Webhook)
    private webhookRepository: Repository<Webhook>,
    private configService: ConfigService,
  ) {}

  async create(clientId: string, createWebhookDto: CreateWebhookDto): Promise<Webhook> {
    const webhook = this.webhookRepository.create({
      clientId,
      ...createWebhookDto,
    });

    // Generate a secret if not provided
    if (!webhook.secret) {
      webhook.secret = crypto.randomBytes(32).toString('hex');
    }

    return this.webhookRepository.save(webhook);
  }

  async findAll(clientId: string): Promise<Webhook[]> {
    return this.webhookRepository.find({ where: { clientId } });
  }

  async findOne(id: string, clientId: string): Promise<Webhook> {
    const webhook = await this.webhookRepository.findOne({ where: { id, clientId } });
    
    if (!webhook) {
      throw new NotFoundException(`Webhook with ID ${id} not found`);
    }
    
    return webhook;
  }

  async update(id: string, clientId: string, updateWebhookDto: UpdateWebhookDto): Promise<Webhook> {
    const webhook = await this.findOne(id, clientId);
    
    // Update webhook properties
    Object.assign(webhook, updateWebhookDto);
    
    return this.webhookRepository.save(webhook);
  }

  async remove(id: string, clientId: string): Promise<void> {
    const result = await this.webhookRepository.delete({ id, clientId });
    
    if (result.affected === 0) {
      throw new NotFoundException(`Webhook with ID ${id} not found`);
    }
  }

  async testWebhook(id: string, clientId: string): Promise<{ success: boolean; message: string }> {
    const webhook = await this.findOne(id, clientId);
    
    if (!webhook.active) {
      throw new BadRequestException('Cannot test an inactive webhook');
    }
    
    const testPayload: WebhookEventPayload = {
      event: WebhookEventType.WEBHOOK_TEST,
      timestamp: new Date().toISOString(),
      data: {
        message: 'This is a test webhook event',
      },
    };
    
    try {
      // Sign the payload if a secret is available
      const headers = { ...webhook.headers };
      
      if (webhook.secret) {
        const signature = this.signPayload(testPayload, webhook.secret);
        headers['X-Webhook-Signature'] = signature;
      }
      
      // Send the test webhook
      await axios.post(webhook.url, testPayload, { headers });
      
      return { 
        success: true, 
        message: 'Test webhook sent successfully' 
      };
    } catch (error) {
      return { 
        success: false, 
        message: `Failed to send test webhook: ${error.message}` 
      };
    }
  }

  async dispatchEvent(event: WebhookEventType, payload: any, clientId?: string): Promise<void> {
    // Find all active webhooks that subscribe to this event
    const query = this.webhookRepository
      .createQueryBuilder('webhook')
      .where('webhook.active = :active', { active: true })
      .andWhere(':event = ANY(webhook.events)', { event });
    
    // Filter by client if provided
    if (clientId) {
      query.andWhere('webhook.clientId = :clientId', { clientId });
    }
    
    const webhooks = await query.getMany();
    
    // Prepare the webhook payload
    const webhookPayload: WebhookEventPayload = {
      event,
      timestamp: new Date().toISOString(),
      data: payload,
    };
    
    // Send the webhook to all subscribers
    const maxRetries = this.configService.get<number>('WEBHOOK_RETRY_ATTEMPTS', 3);
    const retryDelay = this.configService.get<number>('WEBHOOK_RETRY_DELAY', 5000);
    
    for (const webhook of webhooks) {
      this.sendWebhookWithRetry(webhook, webhookPayload, maxRetries, retryDelay);
    }
  }

  private async sendWebhookWithRetry(
    webhook: Webhook,
    payload: any,
    maxRetries: number,
    retryDelay: number,
    currentAttempt = 1,
  ): Promise<void> {
    try {
      // Prepare headers
      const headers = { ...webhook.headers };
      
      // Sign the payload if a secret is available
      if (webhook.secret) {
        const signature = this.signPayload(payload, webhook.secret);
        headers['X-Webhook-Signature'] = signature;
      }
      
      // Send the webhook
      await axios.post(webhook.url, payload, { headers });
    } catch (error) {
      // Retry if we haven't exceeded max retries
      if (currentAttempt < maxRetries) {
        // Wait for the retry delay
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        
        // Retry with incremented attempt count
        await this.sendWebhookWithRetry(
          webhook,
          payload,
          maxRetries,
          retryDelay,
          currentAttempt + 1,
        );
      } else {
        // Log the failure after all retries
        console.error(`Failed to send webhook to ${webhook.url} after ${maxRetries} attempts:`, error.message);
      }
    }
  }

  private signPayload(payload: any, secret: string): string {
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(JSON.stringify(payload));
    return hmac.digest('hex');
  }
}