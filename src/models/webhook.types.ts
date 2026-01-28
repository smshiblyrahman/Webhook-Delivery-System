import { DeliveryStatus } from '@prisma/client';

export interface WebhookPayload {
  id: string;
  event: string;
  timestamp: string;
  data: Record<string, any>;
}

export interface WebhookSubscriptionInput {
  url: string;
  events: string[];
  secret?: string;
}

export interface WebhookDeliveryJob {
  deliveryId: string;
  subscriptionId: string;
  url: string;
  secret: string;
  eventType: string;
  payload: WebhookPayload;
  attemptNumber: number;
}

export interface DeliveryResult {
  success: boolean;
  statusCode?: number;
  responseBody?: string;
  responseTime?: number;
  error?: string;
}

export interface RetryConfig {
  maxAttempts: number;
  initialDelay: number;
  maxDelay: number;
  multiplier: number;
}

export interface WebhookSignature {
  timestamp: string;
  signature: string;
}

export interface DeliveryStats {
  total: number;
  pending: number;
  inProgress: number;
  success: number;
  failed: number;
  deadLetter: number;
}
