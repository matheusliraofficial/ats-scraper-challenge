import { Test, TestingModule } from '@nestjs/testing';
import { ConcurrencyService } from './concurrency.service';

// Mock the utils module
jest.mock('../common/utils/promises-limit.util', () => ({
  promisesLimit: (limit: number) => {
    // Return a function that just executes the task immediately
    return <T>(task: () => Promise<T>) => task();
  },
}));

// Mock the retry.util module
jest.mock('../common/utils/retry.util', () => ({
  retry: async <T>(task: () => Promise<T>, options?: { shouldRetry?: (e: unknown) => boolean; maxRetries?: number }) => {
    const maxRetries = options?.maxRetries ?? 4;
    const shouldRetry = options?.shouldRetry ?? (() => true);

    let lastError: unknown;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await task();
      } catch (error) {
        lastError = error;
        if (attempt >= maxRetries || !shouldRetry(error)) {
          throw error;
        }
      }
    }
    throw lastError;
  },
}));

describe('ConcurrencyService', () => {
  let service: ConcurrencyService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ConcurrencyService],
    }).compile();

    service = module.get<ConcurrencyService>(ConcurrencyService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('execute', () => {
    it('should execute task and return result', async () => {
      const task = jest.fn().mockResolvedValue('success');

      const result = await service.execute('example.com', task);

      expect(result).toBe('success');
      expect(task).toHaveBeenCalled();
    });

    it('should handle different domains independently', async () => {
      const results: string[] = [];

      const taskA = async () => {
        results.push('A');
        return 'A';
      };
      const taskB = async () => {
        results.push('B');
        return 'B';
      };

      await Promise.all([
        service.execute('domain-a', taskA),
        service.execute('domain-b', taskB),
      ]);

      expect(results).toContain('A');
      expect(results).toContain('B');
    });

    it('should retry on 429 status code', async () => {
      let attempts = 0;
      const task = jest.fn().mockImplementation(async () => {
        attempts++;
        if (attempts < 2) {
          const error = { response: { status: 429 } };
          throw error;
        }
        return 'success after retry';
      });

      const result = await service.execute('example.com', task);

      expect(result).toBe('success after retry');
      expect(attempts).toBe(2);
    });

    it('should retry on 5xx status codes', async () => {
      let attempts = 0;
      const task = jest.fn().mockImplementation(async () => {
        attempts++;
        if (attempts < 2) {
          const error = { response: { status: 503 } };
          throw error;
        }
        return 'success';
      });

      const result = await service.execute('example.com', task);

      expect(result).toBe('success');
      expect(attempts).toBe(2);
    });

    it('should retry on ECONNABORTED', async () => {
      let attempts = 0;
      const task = jest.fn().mockImplementation(async () => {
        attempts++;
        if (attempts < 2) {
          const error = { code: 'ECONNABORTED' };
          throw error;
        }
        return 'success';
      });

      const result = await service.execute('example.com', task);

      expect(result).toBe('success');
      expect(attempts).toBe(2);
    });

    it('should not retry on 4xx status codes (except 429)', async () => {
      const error = { response: { status: 404 } };
      const task = jest.fn().mockRejectedValue(error);

      await expect(service.execute('example.com', task)).rejects.toEqual(error);
      expect(task).toHaveBeenCalledTimes(1);
    });

    it('should throw after max retries exceeded', async () => {
      const error = { response: { status: 500 } };
      const task = jest.fn().mockRejectedValue(error);

      await expect(service.execute('example.com', task)).rejects.toEqual(error);
      // Default maxRetries is 4, so 5 total attempts
      expect(task).toHaveBeenCalledTimes(5);
    });

    it('should create separate limiters for different domains', async () => {
      const taskA1 = jest.fn().mockResolvedValue('A1');
      const taskA2 = jest.fn().mockResolvedValue('A2');
      const taskB1 = jest.fn().mockResolvedValue('B1');

      await Promise.all([
        service.execute('domain-a', taskA1),
        service.execute('domain-a', taskA2),
        service.execute('domain-b', taskB1),
      ]);

      expect(taskA1).toHaveBeenCalled();
      expect(taskA2).toHaveBeenCalled();
      expect(taskB1).toHaveBeenCalled();
    });
  });
});
