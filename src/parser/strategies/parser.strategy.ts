import { JobPosting } from '../interfaces/job.interface';

/**
 * Result of parsing a page of job listings.
 */
export interface ParseResult {
  /** The jobs parsed from the raw data */
  jobs: JobPosting[];
  /** The next page URL if available */
  nextPageUrl: string | null;
}

/**
 * Interface for parser strategy implementations.
 * Follows the Strategy pattern for extensible parsing.
 */
export interface ParserStrategy {
  /**
   * Determines if this strategy can parse the given data.
   * @param data - The raw data to check
   * @returns true if this strategy can handle the data
   */
  canParse(data: unknown): boolean;

  /**
   * Parses the raw data into job postings.
   * @param domain - The domain being scraped
   * @param data - The raw data to parse
   * @returns ParseResult with jobs and optional next page URL
   */
  parse(domain: string, data: unknown): ParseResult;
}
