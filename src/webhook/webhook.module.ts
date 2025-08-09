import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { WebhookService } from './webhook.service';
import { WebhookEventsService } from './webhook-events.service';
import { WebhookController } from './webhook.controller';
import { Webhook } from './entities/webhook.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Webhook]),
    EventEmitterModule.forRoot(),
  ],
  controllers: [WebhookController],
  providers: [WebhookService, WebhookEventsService],
  exports: [WebhookService, WebhookEventsService],
})
export class WebhookModule {}