import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';

/**
 * Centralized logging service.
 * Wraps console methods for consistent logging with context.
 */
@Injectable()
export class LoggerService implements NestLoggerService {
  private context?: string;

  /**
   * Creates a logger instance with optional context prefix.
   */
  setContext(context: string): this {
    this.context = context;
    return this;
  }

  /**
   * Creates a child logger with a specific context.
   */
  child(context: string): LoggerService {
    const child = new LoggerService();
    child.context = context;
    return child;
  }

  private formatMessage(message: string): string {
    return this.context ? `[${this.context}] ${message}` : message;
  }

  log(message: string, context?: string): void {
    const ctx = context || this.context;
    console.log(ctx ? `[${ctx}] ${message}` : message);
  }

  info(message: string): void {
    console.log(this.formatMessage(message));
  }

  warn(message: string, context?: string): void {
    const ctx = context || this.context;
    console.warn(ctx ? `[${ctx}] ${message}` : message);
  }

  error(message: string, trace?: string, context?: string): void {
    const ctx = context || this.context;
    const prefix = ctx ? `[${ctx}] ` : '';
    console.error(`${prefix}${message}`);
    if (trace) {
      console.error(trace);
    }
  }

  debug(message: string, context?: string): void {
    if (process.env.DEBUG) {
      const ctx = context || this.context;
      console.debug(ctx ? `[${ctx}] ${message}` : message);
    }
  }

  verbose(message: string, context?: string): void {
    if (process.env.VERBOSE) {
      const ctx = context || this.context;
      console.log(ctx ? `[${ctx}] ${message}` : message);
    }
  }

  /**
   * Logs scraping progress for a domain.
   */
  scrapeProgress(domain: string, page: number, jobCount: number, url: string): void {
    console.log(`[${domain}] Page ${page}: Scraped ${jobCount} jobs from ${url}`);
  }

  /**
   * Logs endpoint discovery result.
   */
  endpointFound(baseUrl: string, path: string, finalUrl: string): void {
    console.log(`[${baseUrl}] Found endpoint: ${path} -> ${finalUrl}`);
  }

  /**
   * Logs discovery statistics.
   */
  discoveryStats(source: string, count: number): void {
    console.log(`${source}: ${count}`);
  }
}
