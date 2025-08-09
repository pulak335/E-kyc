import { IsEmail, IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ClientStatus } from '../entities/client.entity';

export class UpdateClientDto {
  @ApiPropertyOptional({ description: 'Client name', example: 'Example Corp' })
  @IsString()
  @IsOptional()
  @Length(3, 100)
  name?: string;

  @ApiPropertyOptional({ description: 'Contact email', example: 'api@example.com' })
  @IsEmail()
  @IsOptional()
  contactEmail?: string;

  @ApiPropertyOptional({ description: 'New client secret (will be hashed)', example: 'newSecret123' })
  @IsString()
  @IsOptional()
  @Length(8, 50)
  clientSecret?: string;

  @ApiPropertyOptional({ description: 'Client status', enum: ['active', 'inactive', 'suspended'] })
  @IsEnum(['active', 'inactive', 'suspended'])
  @IsOptional()
  status?: ClientStatus;

  @ApiPropertyOptional({ description: 'Subscription plan ID', example: 'business' })
  @IsString()
  @IsOptional()
  planId?: string;

  @ApiPropertyOptional({ description: 'Additional metadata', type: 'object' })
  @IsOptional()
  metadata?: Record<string, any>;
}