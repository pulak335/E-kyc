# Webhook Module

This module provides webhook functionality for the eKYC service, allowing clients to register webhook endpoints to receive notifications about events such as KYC request completion, failures, and other system events.

## Features

- Register webhook endpoints with custom headers and event filters
- Test webhook delivery
- Secure webhook payloads with signatures
- Automatic retry mechanism for failed webhook deliveries
- Event-based architecture for easy integration with other modules

## Usage Example

### Registering a Webhook (Client Side)

Clients can register webhooks through the API:

```http
POST /v1/webhooks
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "url": "https://example.com/webhook",
  "events": ["kyc.completed", "kyc.failed"], // Use WebhookEventType enum values
  "headers": {
    "X-Custom-Header": "custom-value"
  }
}
```

### Dispatching Events (Server Side)

In your service code, inject the `WebhookEventsService` and emit events:

```typescript
import { Injectable } from '@nestjs/common';
import { WebhookEventsService, KycCompletedEvent, KycFailedEvent } from '../webhook/webhook-events.service';
import { WebhookEventType } from '../webhook/enums/webhook-event-type.enum';

@Injectable()
export class KycService {
  constructor(private webhookEventsService: WebhookEventsService) {}

  async processKycRequest(requestId: string, clientId: string) {
    try {
      // Process KYC request...
      const result = await this.performKycChecks();
      
      // Emit webhook event on success
      // Use the typed event interface
      const kycCompletedEvent: KycCompletedEvent = {
        requestId,
        clientId,
        status: 'approved',
        result,
      };
      this.webhookEventsService.emitKycCompleted(kycCompletedEvent);

      
      return result;
    } catch (error) {
      // Emit webhook event on failure
      // Use the typed event interface
      const kycFailedEvent: KycFailedEvent = {
        requestId,
        clientId,
        error: error.message,
      };
      this.webhookEventsService.emitKycFailed(kycFailedEvent);

      
      throw error;
    }
  }
  
  private async performKycChecks() {
    // Implementation of KYC checks
    return { score: 0.95, verified: true };
  }
}
```

### Webhook Payload Format

Webhook payloads follow this format:

```json
{
  "event": "kyc.completed", // WebhookEventType.KYC_COMPLETED
  "timestamp": "2023-11-01T12:34:56.789Z",
  "data": {
    "requestId": "kyc_1234",
    "clientId": "client_5678",
    "status": "approved",
    "result": {
      "score": 0.95,
      "verified": true
    }
  }
}
```

### Verifying Webhook Signatures

Clients can verify the authenticity of webhook payloads using the signature:

```javascript
// Example verification in Node.js
const crypto = require('crypto');

function verifyWebhookSignature(payload, signature, secret) {
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(JSON.stringify(payload));
  const calculatedSignature = hmac.digest('hex');
  
  return crypto.timingSafeEqual(
    Buffer.from(calculatedSignature),
    Buffer.from(signature)
  );
}

// In your webhook handler
app.post('/webhook', (req, res) => {
  const payload = req.body;
  const signature = req.headers['x-webhook-signature'];
  const secret = 'your_webhook_secret';
  
  if (verifyWebhookSignature(payload, signature, secret)) {
    // Process the webhook
    console.log('Webhook verified:', payload.event);
    res.status(200).send('OK');
  } else {
    console.error('Invalid webhook signature');
    res.status(401).send('Invalid signature');
  }
});
```

## Supported Events

The system supports the following events defined in the `WebhookEventType` enum:

- `WebhookEventType.KYC_COMPLETED` (`kyc.completed`) - Triggered when a KYC request is completed
- `WebhookEventType.KYC_FAILED` (`kyc.failed`) - Triggered when a KYC request fails
- `WebhookEventType.WEBHOOK_TEST` (`webhook.test`) - Used for testing webhook delivery
- `WebhookEventType.SUBSCRIPTION_UPDATED` (`subscription.updated`) - Triggered when a subscription is created or updated
- `WebhookEventType.SUBSCRIPTION_CANCELED` (`subscription.canceled`) - Triggered when a subscription is canceled

Additional events can be added to the enum as the system evolves.