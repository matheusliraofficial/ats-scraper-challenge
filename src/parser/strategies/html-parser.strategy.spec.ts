import { HtmlParserStrategy } from './html-parser.strategy';

describe('HtmlParserStrategy', () => {
  let strategy: HtmlParserStrategy;

  beforeEach(() => {
    strategy = new HtmlParserStrategy();
  });

  describe('canParse', () => {
    it('should return true for strings', () => {
      expect(strategy.canParse('<html></html>')).toBe(true);
      expect(strategy.canParse('')).toBe(true);
      expect(strategy.canParse('plain text')).toBe(true);
    });

    it('should return false for non-strings', () => {
      expect(strategy.canParse([])).toBe(false);
      expect(strategy.canParse(123)).toBe(false);
      expect(strategy.canParse(null)).toBe(false);
      expect(strategy.canParse(undefined)).toBe(false);
      expect(strategy.canParse({})).toBe(false);
    });
  });

  describe('parse', () => {
    const createJobArticle = (options: {
      title: string;
      url: string;
      description?: string;
      location?: string;
      datePosted?: string;
      closingDate?: string;
      contractType?: string;
      refNumber?: string;
      legalEntity?: string;
      department?: string;
    }) => `
      <article class="article--result">
        <div class="article__header__text__title">
          <a href="${options.url}">${options.title}</a>
        </div>
        <div class="article__content">${options.description || ''}</div>
        ${options.location ? `<span class="list-item-location">${options.location}</span>` : ''}
        ${options.datePosted ? `<span class="list-item-posted">Posted ${options.datePosted}</span>` : ''}
        ${options.closingDate ? `<span class="list-item-closingDate">Apply by ${options.closingDate}</span>` : ''}
        ${options.contractType ? `<span class="list-item-contractType">${options.contractType}</span>` : ''}
        ${options.refNumber ? `<span class="list-item-ref">Ref #${options.refNumber}</span>` : ''}
        ${options.legalEntity ? `<span class="list-item-legalEntity">${options.legalEntity}</span>` : ''}
        ${
          options.department
            ? `
          <div class="article__header__text__subtitle">First subtitle</div>
          <div class="article__header__text__subtitle">${options.department}</div>
        `
            : ''
        }
      </article>
    `;

    it('should parse job from Avature HTML structure', () => {
      const html = createJobArticle({
        title: 'Software Engineer',
        url: 'https://careers.example.com/jobs/123',
        description: 'Build amazing software',
        location: 'New York, NY',
        datePosted: '2026-01-15',
      });

      const result = strategy.parse('example.com', html);

      expect(result.jobs).toHaveLength(1);
      expect(result.jobs[0]).toMatchObject({
        id: '123',
        domain: 'careers.example.com',
        jobTitle: 'Software Engineer',
        jobDescription: 'Build amazing software',
        applicationUrl: 'https://careers.example.com/jobs/123',
        metadata: {
          location: 'New York, NY',
          datePosted: '2026-01-15',
        },
      });
    });

    it('should strip "Posted" prefix from date', () => {
      const html = createJobArticle({
        title: 'Job',
        url: 'https://example.com/jobs/1',
        datePosted: '2026-01-15',
      });

      const result = strategy.parse('example.com', html);

      expect(result.jobs[0].metadata.datePosted).toBe('2026-01-15');
    });

    it('should strip "Apply by" prefix from closing date', () => {
      const html = createJobArticle({
        title: 'Job',
        url: 'https://example.com/jobs/1',
        closingDate: '2026-02-28',
      });

      const result = strategy.parse('example.com', html);

      expect(result.jobs[0].metadata.closingDate).toBe('2026-02-28');
    });

    it('should strip "Ref #" prefix from reference number', () => {
      const html = createJobArticle({
        title: 'Job',
        url: 'https://example.com/jobs/1',
        refNumber: '12345',
      });

      const result = strategy.parse('example.com', html);

      expect(result.jobs[0].metadata.refNumber).toBe('12345');
    });

    it('should extract all metadata fields', () => {
      const html = createJobArticle({
        title: 'Full Job',
        url: 'https://example.com/jobs/1',
        location: 'London, UK',
        datePosted: '2026-01-01',
        closingDate: '2026-02-01',
        contractType: 'Permanent',
        refNumber: '99999',
        legalEntity: 'Acme Corp',
      });

      const result = strategy.parse('example.com', html);

      expect(result.jobs[0].metadata).toMatchObject({
        location: 'London, UK',
        datePosted: '2026-01-01',
        closingDate: '2026-02-01',
        contractType: 'Permanent',
        refNumber: '99999',
        legalEntity: 'Acme Corp',
      });
    });

    it('should extract department from second subtitle', () => {
      const html = createJobArticle({
        title: 'Job',
        url: 'https://example.com/jobs/1',
        department: 'Engineering Department',
      });

      const result = strategy.parse('example.com', html);

      expect(result.jobs[0].metadata.department).toBe('Engineering Department');
    });

    it('should parse multiple jobs', () => {
      const html = `
        ${createJobArticle({ title: 'Job 1', url: 'https://example.com/jobs/1' })}
        ${createJobArticle({ title: 'Job 2', url: 'https://example.com/jobs/2' })}
        ${createJobArticle({ title: 'Job 3', url: 'https://example.com/jobs/3' })}
      `;

      const result = strategy.parse('example.com', html);

      expect(result.jobs).toHaveLength(3);
      expect(result.jobs.map((j) => j.jobTitle)).toEqual(['Job 1', 'Job 2', 'Job 3']);
    });

    it('should skip articles without title or URL', () => {
      const html = `
        <article class="article--result">
          <div class="article__header__text__title">
            <a href="">No title job</a>
          </div>
        </article>
        <article class="article--result">
          <div class="article__header__text__title">
            <a href="https://example.com/jobs/1">Valid Job</a>
          </div>
        </article>
      `;

      const result = strategy.parse('example.com', html);

      expect(result.jobs).toHaveLength(1);
      expect(result.jobs[0].jobTitle).toBe('Valid Job');
    });

    it('should extract next page URL from pagination', () => {
      const html = `
        ${createJobArticle({ title: 'Job', url: 'https://example.com/jobs/1' })}
        <a class="paginationNextLink" href="/jobs?page=2">Next</a>
      `;

      const result = strategy.parse('example.com', html);

      expect(result.nextPageUrl).toBe('/jobs?page=2');
    });

    it('should return null when no pagination link exists', () => {
      const html = createJobArticle({ title: 'Job', url: 'https://example.com/jobs/1' });

      const result = strategy.parse('example.com', html);

      expect(result.nextPageUrl).toBeNull();
    });

    it('should return empty jobs for HTML without job articles', () => {
      const html = '<html><body><p>No jobs here</p></body></html>';

      const result = strategy.parse('example.com', html);

      expect(result.jobs).toHaveLength(0);
    });

    it('should extract job ID from URL path', () => {
      const html = createJobArticle({
        title: 'Job',
        url: 'https://example.com/careers/jobs/SearchJobs/54321',
      });

      const result = strategy.parse('example.com', html);

      expect(result.jobs[0].id).toBe('54321');
    });

    it('should handle empty domain extraction gracefully', () => {
      const html = `
        <article class="article--result">
          <div class="article__header__text__title">
            <a href="/relative/path/123">Job Title</a>
          </div>
        </article>
      `;

      const result = strategy.parse('example.com', html);

      // Should handle relative URLs gracefully (domain will be empty string)
      expect(result.jobs[0].domain).toBe('');
    });
  });
});
