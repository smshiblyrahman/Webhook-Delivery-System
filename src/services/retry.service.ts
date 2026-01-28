import { RetryConfig } from '@/models/webhook.types';

export class RetryService {
  private config: RetryConfig;

  constructor() {
    this.config = {
      maxAttempts: parseInt(process.env.MAX_RETRY_ATTEMPTS || '5'),
      initialDelay: parseInt(process.env.INITIAL_RETRY_DELAY || '1000'),
      maxDelay: parseInt(process.env.MAX_RETRY_DELAY || '3600000'),
      multiplier: parseInt(process.env.BACKOFF_MULTIPLIER || '2'),
    };
  }

  calculateNextRetry(attemptNumber: number): Date | null {
    if (attemptNumber >= this.config.maxAttempts) {
      return null; // No more retries
    }

    const delay = this.calculateDelay(attemptNumber);
    return new Date(Date.now() + delay);
  }

  calculateDelay(attemptNumber: number): number {
    // Exponential backoff: initialDelay * (multiplier ^ attemptNumber)
    const exponentialDelay =
      this.config.initialDelay * Math.pow(this.config.multiplier, attemptNumber);

    // Add jitter (random value between 0-1000ms)
    const jitter = Math.random() * 1000;

    // Cap at max delay
    return Math.min(exponentialDelay + jitter, this.config.maxDelay);
  }

  shouldRetry(attemptNumber: number, statusCode?: number): boolean {
    // Don't retry if max attempts reached
    if (attemptNumber >= this.config.maxAttempts) {
      return false;
    }

    // Don't retry on client errors (4xx except 429)
    if (statusCode && statusCode >= 400 && statusCode < 500 && statusCode !== 429) {
      return false;
    }

    return true;
  }

  getRetryInfo(attemptNumber: number) {
    return {
      attemptNumber,
      maxAttempts: this.config.maxAttempts,
      nextDelay: this.calculateDelay(attemptNumber),
      nextRetryAt: this.calculateNextRetry(attemptNumber),
    };
  }
}

export default new RetryService();
