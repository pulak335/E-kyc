import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import * as Joi from 'joi';
import { join } from 'path';

@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      envFilePath: join(process.cwd(), '.env'),
      validationSchema: Joi.object({
        // Server
        PORT: Joi.number().default(3000),
        NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
        
        // Database
        DB_HOST: Joi.string().required(),
        DB_PORT: Joi.number().default(5432),
        DB_USERNAME: Joi.string().required(),
        DB_PASSWORD: Joi.string().required(),
        DB_DATABASE: Joi.string().required(),
        
        // JWT
        JWT_SECRET: Joi.string().required(),
        JWT_EXPIRATION: Joi.number().default(900),
        
        // Redis
        REDIS_HOST: Joi.string().required(),
        REDIS_PORT: Joi.number().default(6379),
        
        // File Storage
        FILE_STORAGE_TYPE: Joi.string().valid('local', 's3').default('local'),
        FILE_STORAGE_PATH: Joi.string().when('FILE_STORAGE_TYPE', {
          is: 'local',
          then: Joi.string().required(),
          otherwise: Joi.string().optional(),
        }),
        
        // S3 (optional)
        S3_BUCKET: Joi.string().when('FILE_STORAGE_TYPE', {
          is: 's3',
          then: Joi.string().required(),
          otherwise: Joi.string().optional(),
        }),
        S3_REGION: Joi.string().when('FILE_STORAGE_TYPE', {
          is: 's3',
          then: Joi.string().required(),
          otherwise: Joi.string().optional(),
        }),
        S3_ACCESS_KEY: Joi.string().when('FILE_STORAGE_TYPE', {
          is: 's3',
          then: Joi.string().required(),
          otherwise: Joi.string().optional(),
        }),
        S3_SECRET_KEY: Joi.string().when('FILE_STORAGE_TYPE', {
          is: 's3',
          then: Joi.string().required(),
          otherwise: Joi.string().optional(),
        }),
        
        // Rate Limiting
        THROTTLE_TTL: Joi.number().default(60),
        THROTTLE_LIMIT: Joi.number().default(100),
        
        // Webhook
        WEBHOOK_RETRY_ATTEMPTS: Joi.number().default(3),
        WEBHOOK_RETRY_DELAY: Joi.number().default(5000),
      }),
    }),
  ],
  exports: [NestConfigModule],
})
export class ConfigModule {}