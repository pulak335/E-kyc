import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request } from '@nestjs/common';
import { WebhookService } from './webhook.service';
import { CreateWebhookDto } from './dto/create-webhook.dto';
import { UpdateWebhookDto } from './dto/update-webhook.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ScopesGuard } from '../auth/guards/scopes.guard';
import { Scopes } from '../auth/decorators/scopes.decorator';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Webhooks')
@Controller('v1/webhooks')
@UseGuards(JwtAuthGuard, ScopesGuard)
@ApiBearerAuth()
export class WebhookController {
  constructor(private readonly webhookService: WebhookService) {}

  @Post()
  @Scopes('webhook:subscribe')
  @ApiOperation({ summary: 'Register a new webhook endpoint' })
  @ApiResponse({ status: 201, description: 'The webhook has been successfully created.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient scopes.' })
  create(@Request() req, @Body() createWebhookDto: CreateWebhookDto) {
    return this.webhookService.create(req.user.clientId, createWebhookDto);
  }

  @Get()
  @Scopes('webhook:subscribe')
  @ApiOperation({ summary: 'List all webhooks for the authenticated client' })
  @ApiResponse({ status: 200, description: 'List of webhooks.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient scopes.' })
  findAll(@Request() req) {
    return this.webhookService.findAll(req.user.clientId);
  }

  @Get(':id')
  @Scopes('webhook:subscribe')
  @ApiOperation({ summary: 'Get a specific webhook by ID' })
  @ApiResponse({ status: 200, description: 'The webhook details.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient scopes.' })
  @ApiResponse({ status: 404, description: 'Webhook not found.' })
  findOne(@Param('id') id: string, @Request() req) {
    return this.webhookService.findOne(id, req.user.clientId);
  }

  @Patch(':id')
  @Scopes('webhook:subscribe')
  @ApiOperation({ summary: 'Update a webhook' })
  @ApiResponse({ status: 200, description: 'The webhook has been successfully updated.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient scopes.' })
  @ApiResponse({ status: 404, description: 'Webhook not found.' })
  update(
    @Param('id') id: string,
    @Request() req,
    @Body() updateWebhookDto: UpdateWebhookDto,
  ) {
    return this.webhookService.update(id, req.user.clientId, updateWebhookDto);
  }

  @Delete(':id')
  @Scopes('webhook:subscribe')
  @ApiOperation({ summary: 'Delete a webhook' })
  @ApiResponse({ status: 200, description: 'The webhook has been successfully deleted.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient scopes.' })
  @ApiResponse({ status: 404, description: 'Webhook not found.' })
  remove(@Param('id') id: string, @Request() req) {
    return this.webhookService.remove(id, req.user.clientId);
  }

  @Post(':id/test')
  @Scopes('webhook:subscribe')
  @ApiOperation({ summary: 'Test a webhook by sending a test event' })
  @ApiResponse({ status: 200, description: 'Test result.' })
  @ApiResponse({ status: 400, description: 'Bad request - webhook is inactive.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient scopes.' })
  @ApiResponse({ status: 404, description: 'Webhook not found.' })
  testWebhook(@Param('id') id: string, @Request() req) {
    return this.webhookService.testWebhook(id, req.user.clientId);
  }
}