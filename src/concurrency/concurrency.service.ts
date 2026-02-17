import { Injectable } from '@nestjs/common';
import { promisesLimit, retry, CONFIG } from '../common';

interface ErrorWithResponse {
  response?: { status?: number };
  code?: string;
}

/**
 * Service for managing concurrent HTTP requests with rate limiting.
 * Provides global and per-domain concurrency limits with automatic retry.
 */
@Injectable()
export class ConcurrencyService {
  private globalLimit = promisesLimit(CONFIG.concurrency.globalLimit);
  private domainLimits = new Map<string, ReturnType<typeof promisesLimit>>();

  private getDomainLimiter(domain: string) {
    if (!this.domainLimits.has(domain)) {
      this.domainLimits.set(domain, promisesLimit(CONFIG.concurrency.perDomainLimit));
    }
    return this.domainLimits.get(domain)!;
  }

  /**
   * Executes a task with concurrency limiting and automatic retry.
   * @param domain - The domain for per-domain rate limiting
   * @param task - The async task to execute
   * @returns The task result
   */
  async execute<T>(domain: string, task: () => Promise<T>): Promise<T> {
    const domainLimiter = this.getDomainLimiter(domain);

    return this.globalLimit(() =>
      domainLimiter(() =>
        retry(task, {
          maxRetries: CONFIG.concurrency.maxRetries,
          shouldRetry: (error: unknown) => {
            const err = error as ErrorWithResponse;
            const status = err?.response?.status;
            return status === 429 || (status !== undefined && status >= 500) || err?.code === 'ECONNABORTED';
          },
        }),
      ),
    );
  }
}
