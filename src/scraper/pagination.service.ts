import { Injectable } from '@nestjs/common';
import axios, { AxiosError, isAxiosError } from 'axios';
import { ConcurrencyService } from '../concurrency';
import { ParserService } from '../parser';
import { OutputService } from '../output';
import {
  LoggerService,
  CONFIG,
  SCRAPER_HEADERS,
  extractHostname,
} from '../common';

/**
 * Handles pagination logic for scraping job listings.
 * Extracted from ScraperService for Single Responsibility.
 */
@Injectable()
export class PaginationService {
  constructor(
    private readonly concurrency: ConcurrencyService,
    private readonly parser: ParserService,
    private readonly outputService: OutputService,
    private readonly logger: LoggerService,
  ) {}

  /**
   * Scrapes all pages of a job listing starting from the initial URL.
   * Follows pagination links until no more pages or max limit reached.
   */
  async scrapeWithPagination(initialUrl: string): Promise<void> {
    let currentPageUrl: string | null = initialUrl;
    const domain = extractHostname(initialUrl);
    let pageCount = 0;

    while (currentPageUrl && pageCount < CONFIG.scraper.maxPages) {
      pageCount++;
      const urlToFetch = currentPageUrl;

      try {
        const response = await this.fetchPage(domain, urlToFetch);
        const parseResult = this.parser.parse(domain, response.data);

        if (parseResult.jobs.length > 0) {
          await this.outputService.write(parseResult.jobs);
          this.logger.scrapeProgress(domain, pageCount, parseResult.jobs.length, urlToFetch);
        } else {
          this.logger.warn(`Page ${pageCount}: No jobs found on ${urlToFetch}`, domain);
          if (pageCount === 1) {
            currentPageUrl = null;
            continue;
          }
        }

        currentPageUrl = this.resolveNextPageUrl(parseResult.nextPageUrl, urlToFetch);
      } catch (error: unknown) {
        currentPageUrl = this.handleError(error, domain, urlToFetch);
      }
    }

    if (pageCount >= CONFIG.scraper.maxPages) {
      this.logger.warn(`Reached max page limit (${CONFIG.scraper.maxPages}). Stopping.`, domain);
    }

    this.logger.log(`Completed scraping. Total pages: ${pageCount}`, domain);
  }

  private async fetchPage(domain: string, url: string) {
    return this.concurrency.execute(domain, () =>
      axios.get(url, {
        timeout: CONFIG.scraper.timeout,
        headers: SCRAPER_HEADERS,
      }),
    );
  }

  private resolveNextPageUrl(nextPageUrl: string | null, currentUrl: string): string | null {
    if (!nextPageUrl) return null;
    try {
      return new URL(nextPageUrl, currentUrl).href;
    } catch {
      return null;
    }
  }

  private handleError(error: unknown, domain: string, url: string): null {
    if (isAxiosError(error)) {
      const axiosError = error as AxiosError;
      const status = axiosError.response?.status;

      if (status === 403 || status === 404 || status === 406) {
        this.logger.warn(`${status} on ${url}. Skipping this job listing chain.`, domain);
      } else {
        this.logger.error(
          `Error scraping ${url}: ${axiosError.message}. Stopping pagination.`,
          undefined,
          domain,
        );
      }
    } else {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Error scraping ${url}: ${message}. Stopping pagination.`, undefined, domain);
    }

    return null;
  }
}
