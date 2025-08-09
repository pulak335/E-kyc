import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { WebhookEventType } from '../enums/webhook-event-type.enum';

@Entity('webhooks')
export class Webhook {
  @PrimaryGeneratedColumn('uuid')
  @ApiProperty({ description: 'Unique identifier for the webhook' })
  id: string;

  @Column({ type: 'uuid' })
  @ApiProperty({ description: 'Client ID that owns this webhook' })
  clientId: string;

  @Column()
  @ApiProperty({ description: 'URL where webhook events will be sent' })
  url: string;

  @Column({ default: true })
  @ApiProperty({ description: 'Whether the webhook is active' })
  active: boolean;

  @Column({ type: 'json', default: {} })
  @ApiProperty({ description: 'Custom headers to be sent with the webhook' })
  headers: Record<string, string>;

  @Column({ type: 'simple-array', default: '' })
  @ApiProperty({ 
    description: 'Event types this webhook subscribes to',
    enum: WebhookEventType,
    isArray: true,
    example: [WebhookEventType.KYC_COMPLETED, WebhookEventType.KYC_FAILED]
  })
  events: WebhookEventType[];

  @Column({ type: 'varchar', nullable: true })
  @ApiProperty({ description: 'Secret used to sign webhook payloads' })
  secret?: string;

  @CreateDateColumn()
  @ApiProperty({ description: 'When the webhook was created' })
  createdAt: Date;

  @UpdateDateColumn()
  @ApiProperty({ description: 'When the webhook was last updated' })
  updatedAt: Date;
}