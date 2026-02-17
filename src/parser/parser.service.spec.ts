import { Test, TestingModule } from '@nestjs/testing';
import { ParserService } from './parser.service';
import { JsonParserStrategy } from './strategies/json-parser.strategy';
import { HtmlParserStrategy } from './strategies/html-parser.strategy';
import { LoggerService } from '../common';

describe('ParserService', () => {
  let service: ParserService;
  let jsonParser: JsonParserStrategy;
  let htmlParser: HtmlParserStrategy;
  let logger: LoggerService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ParserService,
        JsonParserStrategy,
        HtmlParserStrategy,
        {
          provide: LoggerService,
          useValue: {
            log: jest.fn(),
            warn: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<ParserService>(ParserService);
    jsonParser = module.get<JsonParserStrategy>(JsonParserStrategy);
    htmlParser = module.get<HtmlParserStrategy>(HtmlParserStrategy);
    logger = module.get<LoggerService>(LoggerService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('parse', () => {
    it('should use JsonParserStrategy for array input', () => {
      const jsonParseSpy = jest.spyOn(jsonParser, 'parse');
      const htmlParseSpy = jest.spyOn(htmlParser, 'parse');

      const rawJobs = [
        { id: '1', title: 'Job', applyUrl: 'https://example.com/apply' },
      ];

      service.parse('example.com', rawJobs);

      expect(jsonParseSpy).toHaveBeenCalledWith('example.com', rawJobs);
      expect(htmlParseSpy).not.toHaveBeenCalled();
    });

    it('should use HtmlParserStrategy for string input', () => {
      const jsonParseSpy = jest.spyOn(jsonParser, 'parse');
      const htmlParseSpy = jest.spyOn(htmlParser, 'parse');

      const html = '<html><body>Test</body></html>';

      service.parse('example.com', html);

      expect(htmlParseSpy).toHaveBeenCalledWith('example.com', html);
      expect(jsonParseSpy).not.toHaveBeenCalled();
    });

    it('should log warning for unparseable input', () => {
      const result = service.parse('example.com', 12345);

      expect(logger.warn).toHaveBeenCalledWith(
        'Cannot parse: input is not an array or string',
        'example.com',
      );
      expect(result).toEqual({ jobs: [], nextPageUrl: null });
    });

    it('should log warning for null input', () => {
      const result = service.parse('example.com', null);

      expect(logger.warn).toHaveBeenCalled();
      expect(result.jobs).toHaveLength(0);
    });

    it('should log warning for undefined input', () => {
      const result = service.parse('example.com', undefined);

      expect(logger.warn).toHaveBeenCalled();
      expect(result.jobs).toHaveLength(0);
    });

    it('should log warning for object input', () => {
      const result = service.parse('example.com', { key: 'value' });

      expect(logger.warn).toHaveBeenCalled();
      expect(result.jobs).toHaveLength(0);
    });

    it('should log parsed job count', () => {
      const rawJobs = [
        { id: '1', title: 'Job 1', applyUrl: 'https://example.com/1' },
        { id: '2', title: 'Job 2', applyUrl: 'https://example.com/2' },
      ];

      service.parse('example.com', rawJobs);

      expect(logger.log).toHaveBeenCalledWith('Parsed 2 jobs', 'example.com');
    });

    it('should return ParseResult with jobs and nextPageUrl', () => {
      const html = `
        <article class="article--result">
          <div class="article__header__text__title">
            <a href="https://example.com/jobs/1">Job Title</a>
          </div>
        </article>
        <a class="paginationNextLink" href="/page/2">Next</a>
      `;

      const result = service.parse('example.com', html);

      expect(result.jobs).toHaveLength(1);
      expect(result.nextPageUrl).toBe('/page/2');
    });
  });
});
