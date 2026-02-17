/**
 * Application configuration constants.
 * Centralized location for all configurable values.
 */

export const CONFIG = {
  /**
   * Scraper settings
   */
  scraper: {
    /** Maximum pages to scrape per job listing (safety limit) */
    maxPages: 500,
    /** Request timeout in milliseconds */
    timeout: 15000,
  },

  /**
   * Concurrency settings
   */
  concurrency: {
    /** Global concurrent request limit */
    globalLimit: 50,
    /** Per-domain concurrent request limit */
    perDomainLimit: 5,
    /** Maximum retry attempts for failed requests */
    maxRetries: 4,
  },

  /**
   * Discovery settings
   */
  discovery: {
    /** Concurrent validation limit for starter pack URLs */
    validationConcurrency: 10,
    /** crt.sh API URL for Avature subdomain discovery */
    crtShUrl: 'https://crt.sh/?q=%.avature.net&output=json',
  },

  /**
   * File paths
   */
  paths: {
    /** Output file for scraped jobs */
    jobsOutput: './output/jobs.json',
    /** Output file for discovered domains */
    domainsOutput: './output/domains.txt',
    /** Input file for starter pack URLs */
    starterPack: './input/starter-pack.txt',
  },
} as const;
