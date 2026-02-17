import { JsonParserStrategy } from './json-parser.strategy';

describe('JsonParserStrategy', () => {
  let strategy: JsonParserStrategy;

  beforeEach(() => {
    strategy = new JsonParserStrategy();
  });

  describe('canParse', () => {
    it('should return true for arrays', () => {
      expect(strategy.canParse([])).toBe(true);
      expect(strategy.canParse([1, 2, 3])).toBe(true);
      expect(strategy.canParse([{ id: 1 }])).toBe(true);
    });

    it('should return false for non-arrays', () => {
      expect(strategy.canParse('string')).toBe(false);
      expect(strategy.canParse(123)).toBe(false);
      expect(strategy.canParse(null)).toBe(false);
      expect(strategy.canParse(undefined)).toBe(false);
      expect(strategy.canParse({})).toBe(false);
    });
  });

  describe('parse', () => {
    it('should parse job array with standard fields', () => {
      const rawJobs = [
        {
          id: '123',
          title: 'Software Engineer',
          description: 'Build great software',
          applyUrl: 'https://example.com/apply/123',
          location: 'New York',
          department: 'Engineering',
          datePosted: '2026-01-15',
        },
      ];

      const result = strategy.parse('example.com', rawJobs);

      expect(result.jobs).toHaveLength(1);
      expect(result.jobs[0]).toMatchObject({
        id: '123',
        domain: 'example.com',
        jobTitle: 'Software Engineer',
        jobDescription: 'Build great software',
        applicationUrl: 'https://example.com/apply/123',
        metadata: {
          location: 'New York',
          department: 'Engineering',
          datePosted: '2026-01-15',
        },
      });
      expect(result.jobs[0].scrapedAt).toBeDefined();
      expect(result.nextPageUrl).toBeNull();
    });

    it('should handle alternative field names (jobId, jobTitle, url)', () => {
      const rawJobs = [
        {
          jobId: '456',
          jobTitle: 'Product Manager',
          description: 'Lead product',
          url: 'https://example.com/jobs/456',
        },
      ];

      const result = strategy.parse('example.com', rawJobs);

      expect(result.jobs[0].id).toBe('456');
      expect(result.jobs[0].jobTitle).toBe('Product Manager');
      expect(result.jobs[0].applicationUrl).toBe('https://example.com/jobs/456');
    });

    it('should handle requisitionId as id', () => {
      const rawJobs = [
        {
          requisitionId: 'REQ-789',
          title: 'Designer',
          applyUrl: 'https://example.com/apply',
        },
      ];

      const result = strategy.parse('example.com', rawJobs);

      expect(result.jobs[0].id).toBe('REQ-789');
    });

    it('should handle missing optional fields', () => {
      const rawJobs = [
        {
          title: 'Minimal Job',
          applyUrl: 'https://example.com/apply',
        },
      ];

      const result = strategy.parse('example.com', rawJobs);

      expect(result.jobs[0].id).toBe('');
      expect(result.jobs[0].jobDescription).toBe('');
      expect(result.jobs[0].metadata).toEqual({
        location: undefined,
        department: undefined,
        datePosted: undefined,
      });
    });

    it('should parse multiple jobs', () => {
      const rawJobs = [
        { id: '1', title: 'Job 1', applyUrl: 'https://example.com/1' },
        { id: '2', title: 'Job 2', applyUrl: 'https://example.com/2' },
        { id: '3', title: 'Job 3', applyUrl: 'https://example.com/3' },
      ];

      const result = strategy.parse('example.com', rawJobs);

      expect(result.jobs).toHaveLength(3);
      expect(result.jobs.map((j) => j.id)).toEqual(['1', '2', '3']);
    });

    it('should return empty jobs array for empty input', () => {
      const result = strategy.parse('example.com', []);

      expect(result.jobs).toHaveLength(0);
      expect(result.nextPageUrl).toBeNull();
    });

    it('should always return null for nextPageUrl (JSON has no pagination)', () => {
      const rawJobs = [
        { id: '1', title: 'Job', applyUrl: 'https://example.com/apply' },
      ];

      const result = strategy.parse('example.com', rawJobs);

      expect(result.nextPageUrl).toBeNull();
    });

    it('should handle null description gracefully', () => {
      const rawJobs = [
        {
          id: '1',
          title: 'Job',
          description: null,
          applyUrl: 'https://example.com/apply',
        },
      ];

      const result = strategy.parse('example.com', rawJobs);

      expect(result.jobs[0].jobDescription).toBe('');
    });
  });
});
