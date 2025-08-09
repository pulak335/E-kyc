import { IsUrl, IsBoolean, IsOptional, IsString, IsArray, IsObject } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PartialType } from '@nestjs/swagger';
import { CreateWebhookDto } from './create-webhook.dto';

export class UpdateWebhookDto extends PartialType(CreateWebhookDto) {
  @IsUrl({}, { message: 'URL must be a valid URL' })
  @IsOptional()
  @ApiPropertyOptional({ description: 'URL where webhook events will be sent' })
  url?: string;

  @IsBoolean()
  @IsOptional()
  @ApiPropertyOptional({ description: 'Whether the webhook is active' })
  active?: boolean;

  @IsObject()
  @IsOptional()
  @ApiPropertyOptional({ description: 'Custom headers to be sent with the webhook' })
  headers?: Record<string, string>;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @ApiPropertyOptional({ 
    description: 'Event types this webhook subscribes to', 
    example: ['kyc.completed', 'kyc.failed']
  })
  events?: string[];

  @IsString()
  @IsOptional()
  @ApiPropertyOptional({ description: 'Secret used to sign webhook payloads' })
  secret?: string;
}