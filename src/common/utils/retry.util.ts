/**
 * Options for retry behavior.
 */
export interface RetryOptions {
  /** Maximum number of retry attempts (default: 4) */
  maxRetries?: number;
  /** Base delay in milliseconds for exponential backoff (default: 500) */
  baseDelayMs?: number;
  /** Function to determine if an error should trigger a retry */
  shouldRetry?: (error: unknown) => boolean;
}

/**
 * Executes a task with exponential backoff retry logic.
 * @param task - The async task to execute
 * @param options - Retry configuration options
 * @param attempt - Current attempt number (internal use)
 * @returns The task result on success
 * @throws The last error if all retries are exhausted
 */
export async function retry<T>(
  task: () => Promise<T>,
  options: RetryOptions = {},
  attempt = 0,
): Promise<T> {
  const {
    maxRetries = 4,
    baseDelayMs = 500,
    shouldRetry = () => true,
  } = options;

  try {
    return await task();
  } catch (error: unknown) {
    if (attempt >= maxRetries || !shouldRetry(error)) {
      throw error;
    }

    // Exponential backoff with jitter
    const delay = baseDelayMs * 2 ** attempt + Math.floor(Math.random() * 200);
    await new Promise((resolve) => setTimeout(resolve, delay));

    return retry(task, options, attempt + 1);
  }
}
