import {
  normalizeUrlForComparison,
  normalizeDomain,
  extractHostname,
} from './url.util';

describe('url.util', () => {
  describe('normalizeUrlForComparison', () => {
    it('should return hostname and pathname without trailing slash', () => {
      const url = 'https://example.com/path/to/resource/';
      const result = normalizeUrlForComparison(url);
      expect(result).toBe('example.com/path/to/resource');
    });

    it('should ignore query parameters', () => {
      const url = 'https://example.com/path?query=value&other=123';
      const result = normalizeUrlForComparison(url);
      expect(result).toBe('example.com/path');
    });

    it('should ignore hash fragments', () => {
      const url = 'https://example.com/path#section';
      const result = normalizeUrlForComparison(url);
      expect(result).toBe('example.com/path');
    });

    it('should handle root path', () => {
      const url = 'https://example.com/';
      const result = normalizeUrlForComparison(url);
      expect(result).toBe('example.com');
    });

    it('should handle URLs without trailing slash', () => {
      const url = 'https://example.com/path';
      const result = normalizeUrlForComparison(url);
      expect(result).toBe('example.com/path');
    });

    it('should return original string for invalid URLs', () => {
      const invalidUrl = 'not-a-valid-url';
      const result = normalizeUrlForComparison(invalidUrl);
      expect(result).toBe(invalidUrl);
    });

    it('should handle subdomains', () => {
      const url = 'https://careers.example.com/jobs/search';
      const result = normalizeUrlForComparison(url);
      expect(result).toBe('careers.example.com/jobs/search');
    });
  });

  describe('normalizeDomain', () => {
    it('should add https:// prefix to domain without protocol', () => {
      const domain = 'example.com';
      const result = normalizeDomain(domain);
      expect(result).toBe('https://example.com');
    });

    it('should preserve existing https:// protocol', () => {
      const domain = 'https://example.com';
      const result = normalizeDomain(domain);
      expect(result).toBe('https://example.com');
    });

    it('should preserve existing http:// protocol', () => {
      const domain = 'http://example.com';
      const result = normalizeDomain(domain);
      expect(result).toBe('http://example.com');
    });

    it('should handle subdomains', () => {
      const domain = 'careers.avature.net';
      const result = normalizeDomain(domain);
      expect(result).toBe('https://careers.avature.net');
    });

    it('should handle domain with path', () => {
      const domain = 'example.com/path';
      const result = normalizeDomain(domain);
      expect(result).toBe('https://example.com/path');
    });
  });

  describe('extractHostname', () => {
    it('should extract hostname from URL with path', () => {
      const url = 'https://example.com/path/to/resource';
      const result = extractHostname(url);
      expect(result).toBe('example.com');
    });

    it('should extract hostname from URL with query params', () => {
      const url = 'https://example.com?query=value';
      const result = extractHostname(url);
      expect(result).toBe('example.com');
    });

    it('should extract subdomain', () => {
      const url = 'https://careers.avature.net/jobs';
      const result = extractHostname(url);
      expect(result).toBe('careers.avature.net');
    });

    it('should return original string for invalid URLs', () => {
      const invalidUrl = 'not-a-url';
      const result = extractHostname(invalidUrl);
      expect(result).toBe(invalidUrl);
    });

    it('should handle URL with port', () => {
      const url = 'https://example.com:8080/path';
      const result = extractHostname(url);
      expect(result).toBe('example.com');
    });
  });
});
