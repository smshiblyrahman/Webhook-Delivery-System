import retryService from '@/services/retry.service';

describe('RetryService', () => {
  describe('calculateDelay', () => {
    it('should calculate exponential backoff correctly', () => {
      const delay0 = retryService.calculateDelay(0);
      const delay1 = retryService.calculateDelay(1);
      const delay2 = retryService.calculateDelay(2);

      expect(delay0).toBeGreaterThanOrEqual(1000);
      expect(delay1).toBeGreaterThanOrEqual(2000);
      expect(delay2).toBeGreaterThanOrEqual(4000);
    });

    it('should not exceed max delay', () => {
      const delay = retryService.calculateDelay(100);
      expect(delay).toBeLessThanOrEqual(3600000);
    });
  });

  describe('shouldRetry', () => {
    it('should not retry on 4xx errors except 429', () => {
      expect(retryService.shouldRetry(1, 400)).toBe(false);
      expect(retryService.shouldRetry(1, 404)).toBe(false);
      expect(retryService.shouldRetry(1, 429)).toBe(true);
    });

    it('should retry on 5xx errors', () => {
      expect(retryService.shouldRetry(1, 500)).toBe(true);
      expect(retryService.shouldRetry(1, 503)).toBe(true);
    });

    it('should not retry if max attempts reached', () => {
      expect(retryService.shouldRetry(5, 500)).toBe(false);
    });
  });
});
