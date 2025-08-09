/**
 * Enum defining all supported webhook event types
 */
export enum WebhookEventType {
  /**
   * Triggered when a KYC request is completed successfully
   */
  KYC_COMPLETED = 'kyc.completed',
  
  /**
   * Triggered when a KYC request fails
   */
  KYC_FAILED = 'kyc.failed',
  
  /**
   * Used for testing webhook delivery
   */
  WEBHOOK_TEST = 'webhook.test',
  
  /**
   * Triggered when a subscription is created or updated
   */
  SUBSCRIPTION_UPDATED = 'subscription.updated',
  
  /**
   * Triggered when a subscription is canceled
   */
  SUBSCRIPTION_CANCELED = 'subscription.canceled',
}