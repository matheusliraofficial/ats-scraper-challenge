import { Injectable } from '@nestjs/common';
import { EndpointService } from './endpoint.service';
import { PaginationService } from './pagination.service';
import { LoggerService } from '../common';

/**
 * Main scraper service orchestrating endpoint discovery and job scraping.
 * Delegates pagination logic to PaginationService (Single Responsibility).
 */
@Injectable()
export class ScraperService {
  constructor(
    private readonly endpoint: EndpointService,
    private readonly pagination: PaginationService,
    private readonly logger: LoggerService,
  ) {}

  /**
   * Scrapes jobs from multiple domains concurrently.
   * @param domains - Array of base domain URLs to scrape
   */
  async scrapeMultiple(domains: string[]): Promise<void> {
    const scrapingPromises = domains.map(async (baseDomain) => {
      const jobListingUrls = await this.endpoint.findEndpoint(baseDomain);

      if (!jobListingUrls || jobListingUrls.length === 0) {
        this.logger.warn(`No job listing URLs found. Skipping.`, baseDomain);
        return;
      }

      await Promise.all(
        jobListingUrls.map((url) => this.pagination.scrapeWithPagination(url)),
      );
    });

    await Promise.allSettled(scrapingPromises);
  }
}
