/**
 * Shared browser headers for HTTP requests.
 * Required by Avature sites to return proper responses.
 */
export const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
} as const;

/**
 * Simplified User-Agent for scraping requests.
 */
export const SCRAPER_USER_AGENT = 'Mozilla/5.0 (compatible; JobScraper/1.0)';

/**
 * Headers specifically for scraping requests (accepts JSON too).
 */
export const SCRAPER_HEADERS = {
  'User-Agent': SCRAPER_USER_AGENT,
  Accept: 'text/html,application/json,application/xhtml+xml',
} as const;
