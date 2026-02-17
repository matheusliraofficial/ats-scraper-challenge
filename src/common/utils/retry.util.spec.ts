import { retry } from './retry.util';

describe('retry.util', () => {
  describe('retry', () => {
    it('should return result on first successful attempt', async () => {
      const task = jest.fn().mockResolvedValue('success');

      const result = await retry(task);

      expect(result).toBe('success');
      expect(task).toHaveBeenCalledTimes(1);
    });

    it('should retry on failure and succeed', async () => {
      const task = jest
        .fn()
        .mockRejectedValueOnce(new Error('fail 1'))
        .mockRejectedValueOnce(new Error('fail 2'))
        .mockResolvedValue('success');

      const result = await retry(task, { baseDelayMs: 1 });

      expect(result).toBe('success');
      expect(task).toHaveBeenCalledTimes(3);
    });

    it('should throw after max retries exceeded', async () => {
      const task = jest.fn().mockRejectedValue(new Error('persistent failure'));

      await expect(retry(task, { maxRetries: 2, baseDelayMs: 1 })).rejects.toThrow(
        'persistent failure',
      );
      expect(task).toHaveBeenCalledTimes(3); // initial + 2 retries
    });

    it('should respect maxRetries option', async () => {
      const task = jest.fn().mockRejectedValue(new Error('fail'));

      await expect(retry(task, { maxRetries: 1, baseDelayMs: 1 })).rejects.toThrow(
        'fail',
      );
      expect(task).toHaveBeenCalledTimes(2); // initial + 1 retry
    });

    it('should not retry when shouldRetry returns false', async () => {
      const error = new Error('non-retryable');
      const task = jest.fn().mockRejectedValue(error);
      const shouldRetry = jest.fn().mockReturnValue(false);

      await expect(retry(task, { shouldRetry })).rejects.toThrow('non-retryable');
      expect(task).toHaveBeenCalledTimes(1);
      expect(shouldRetry).toHaveBeenCalledWith(error);
    });

    it('should use shouldRetry to filter retryable errors', async () => {
      const retryableError = { code: 'RETRY' };
      const nonRetryableError = { code: 'FATAL' };

      const task = jest
        .fn()
        .mockRejectedValueOnce(retryableError)
        .mockRejectedValueOnce(nonRetryableError);

      const shouldRetry = (error: unknown) => {
        return (error as { code: string }).code === 'RETRY';
      };

      await expect(retry(task, { shouldRetry, baseDelayMs: 1 })).rejects.toEqual(
        nonRetryableError,
      );
      expect(task).toHaveBeenCalledTimes(2);
    });

    it('should use default options when none provided', async () => {
      const task = jest.fn().mockRejectedValue(new Error('fail'));

      await expect(retry(task, { baseDelayMs: 1 })).rejects.toThrow('fail');
      // Default maxRetries is 4, so 5 total attempts
      expect(task).toHaveBeenCalledTimes(5);
    });

    it('should apply exponential backoff with increasing delays', async () => {
      const delays: number[] = [];
      const originalSetTimeout = global.setTimeout;

      // Track delay values
      jest.spyOn(global, 'setTimeout').mockImplementation((fn, delay) => {
        delays.push(delay as number);
        return originalSetTimeout(fn, 1); // Execute immediately for test
      });

      const task = jest
        .fn()
        .mockRejectedValueOnce(new Error('fail 1'))
        .mockRejectedValueOnce(new Error('fail 2'))
        .mockResolvedValue('success');

      await retry(task, { baseDelayMs: 100 });

      // First retry: 100 * 2^0 + jitter = 100-299
      // Second retry: 100 * 2^1 + jitter = 200-399
      expect(delays[0]).toBeGreaterThanOrEqual(100);
      expect(delays[0]).toBeLessThan(300);
      expect(delays[1]).toBeGreaterThanOrEqual(200);
      expect(delays[1]).toBeLessThan(400);
      // Second delay should be greater than first (exponential)
      expect(delays[1]).toBeGreaterThan(delays[0]);

      jest.restoreAllMocks();
    });

    it('should pass the error to shouldRetry callback', async () => {
      const specificError = new Error('specific error');
      const task = jest.fn().mockRejectedValue(specificError);
      const shouldRetry = jest.fn().mockReturnValue(false);

      await expect(retry(task, { shouldRetry })).rejects.toThrow('specific error');
      expect(shouldRetry).toHaveBeenCalledWith(specificError);
    });

    it('should handle zero maxRetries', async () => {
      const task = jest.fn().mockRejectedValue(new Error('fail'));

      await expect(retry(task, { maxRetries: 0 })).rejects.toThrow('fail');
      expect(task).toHaveBeenCalledTimes(1);
    });

    it('should work with async tasks that take time', async () => {
      const task = jest.fn().mockImplementation(async () => {
        await new Promise((r) => setTimeout(r, 5));
        return 'delayed success';
      });

      const result = await retry(task);

      expect(result).toBe('delayed success');
      expect(task).toHaveBeenCalledTimes(1);
    });
  });
});
