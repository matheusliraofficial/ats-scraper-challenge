/**
 * URL utilities for normalization and comparison.
 */

/**
 * Normalizes a URL for comparison by removing trailing slashes and query params.
 * @param url - The URL to normalize
 * @returns Normalized URL string (hostname + pathname)
 */
export function normalizeUrlForComparison(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.hostname}${parsed.pathname.replace(/\/$/, '')}`;
  } catch {
    return url;
  }
}

/**
 * Ensures a domain string starts with https://.
 * @param domain - The domain to normalize
 * @returns Domain with https:// prefix
 */
export function normalizeDomain(domain: string): string {
  if (!domain.startsWith('http')) {
    return `https://${domain}`;
  }
  return domain;
}

/**
 * Extracts the hostname from a URL.
 * @param url - The URL to extract hostname from
 * @returns The hostname or the original string if parsing fails
 */
export function extractHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}
