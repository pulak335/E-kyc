/**
 * Interface defining the structure of webhook event payloads
 */
export interface WebhookEventPayload<T = any> {
  /**
   * The event type (e.g., 'kyc.completed', 'kyc.failed')
   */
  event: string;
  
  /**
   * ISO timestamp when the event was generated
   */
  timestamp: string;
  
  /**
   * The actual event data
   */
  data: T;
}