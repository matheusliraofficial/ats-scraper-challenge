import { Injectable } from '@nestjs/common';
import {
  BROWSER_HEADERS,
  normalizeUrlForComparison,
  LoggerService,
} from '../common';

/**
 * Extended list of common Avature endpoint patterns.
 */
const COMMON_PATHS = [
  // Standard Avature patterns
  '/careers/SearchJobs',
  '/careers',
  '/jobs/SearchJobs',
  '/jobs',
  '/jobs/Home',

  // Localized patterns (common variations)
  '/en/careers/SearchJobs',
  '/en_US/careers/SearchJobs',
  '/en_GB/careers/SearchJobs',
  '/en-us/careers/SearchJobs',
  '/en-gb/careers/SearchJobs',
  '/en_US/main/Dashboard',

  // API endpoints
  '/rest/jobs',
  '/api/jobs',
  '/rest/career/jobs',
  '/api/career/jobs',

  // Alternative patterns seen in the wild
  '/experiencedcareers/SearchJobs',
  '/campuscareers/SearchJobs',
  '/Careers/SearchJobs',
  '/CAREERS/SearchJobs',
  '/external/SearchJobs',
  '/external/careers/SearchJobs',
  '/internaljobs/SearchJobs',
  '/campus/SearchJobs',
  '/experienced/SearchJobs',
  '/internalcareers/SearchJobs',
] as const;

/**
 * Service for discovering job listing endpoints on Avature sites.
 */
@Injectable()
export class EndpointService {
  constructor(private readonly logger: LoggerService) {}

  /**
   * Finds valid job listing endpoints for a given base URL.
   * @param baseUrl - The base URL to scan for endpoints
   * @returns Array of valid endpoint URLs or null if none found
   */
  async findEndpoint(baseUrl: string): Promise<string[] | null> {
    const seenFinalUrls = new Set<string>();

    for (const path of COMMON_PATHS) {
      try {
        const url = new URL(path, baseUrl).toString();
        const res = await fetch(url, {
          redirect: 'follow',
          headers: BROWSER_HEADERS,
        });

        if (!res.ok) continue;

        const finalUrl = res.url;
        const normalizedUrl = normalizeUrlForComparison(finalUrl);

        if (seenFinalUrls.has(normalizedUrl)) continue;

        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('text/html') || contentType.includes('application/json')) {
          seenFinalUrls.add(normalizedUrl);
          this.logger.endpointFound(baseUrl, path, finalUrl);
          return [finalUrl];
        }
      } catch {
        continue;
      }
    }

    return null;
  }
}
