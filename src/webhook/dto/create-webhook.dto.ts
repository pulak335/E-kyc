import { IsUrl, IsUUID, IsBoolean, IsOptional, IsString, IsArray, ValidateNested, IsObject, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { WebhookEventType } from '../enums/webhook-event-type.enum';

export class CreateWebhookDto {
  @IsUrl({}, { message: 'URL must be a valid URL' })
  @ApiProperty({ description: 'URL where webhook events will be sent' })
  url: string;

  @IsBoolean()
  @IsOptional()
  @ApiPropertyOptional({ description: 'Whether the webhook is active', default: true })
  active?: boolean;

  @IsObject()
  @IsOptional()
  @ApiPropertyOptional({ description: 'Custom headers to be sent with the webhook' })
  headers?: Record<string, string>;

  @IsArray()
  @IsEnum(WebhookEventType, { each: true })
  @ApiProperty({ 
    description: 'Event types this webhook subscribes to', 
    enum: WebhookEventType,
    isArray: true,
    example: [WebhookEventType.KYC_COMPLETED, WebhookEventType.KYC_FAILED]
  })
  events: WebhookEventType[];

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({ description: 'Secret used to sign webhook payloads' })
  secret?: string;
}