import pLimit from 'p-limit';

export interface PromisesLimitOptions {
  /**
   * @description The maximum number of promises to run concurrently
   * @example 10
   * @type {number}
   */
  limit: number;
}

export function promisesLimit(concurrency: number): ReturnType<typeof pLimit> {
  return pLimit(concurrency);
}
