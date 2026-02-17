import { Test, TestingModule } from '@nestjs/testing';
import { ScraperService } from './scraper.service';
import { EndpointService } from './endpoint.service';
import { PaginationService } from './pagination.service';
import { LoggerService } from '../common';

// Mock the promises-limit.util module
jest.mock('../common/utils/promises-limit.util', () => ({
  promisesLimit: () => {
    return <T>(task: () => Promise<T>) => task();
  },
}));

describe('ScraperService', () => {
  let service: ScraperService;
  let endpoint: EndpointService;
  let pagination: PaginationService;
  let logger: LoggerService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScraperService,
        {
          provide: EndpointService,
          useValue: {
            findEndpoint: jest.fn(),
          },
        },
        {
          provide: PaginationService,
          useValue: {
            scrapeWithPagination: jest.fn(),
          },
        },
        {
          provide: LoggerService,
          useValue: {
            warn: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<ScraperService>(ScraperService);
    endpoint = module.get<EndpointService>(EndpointService);
    pagination = module.get<PaginationService>(PaginationService);
    logger = module.get<LoggerService>(LoggerService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('scrapeMultiple', () => {
    it('should scrape multiple domains concurrently', async () => {
      (endpoint.findEndpoint as jest.Mock)
        .mockResolvedValueOnce(['https://domain1.com/jobs'])
        .mockResolvedValueOnce(['https://domain2.com/jobs']);

      (pagination.scrapeWithPagination as jest.Mock).mockResolvedValue(undefined);

      await service.scrapeMultiple([
        'https://domain1.com',
        'https://domain2.com',
      ]);

      expect(endpoint.findEndpoint).toHaveBeenCalledTimes(2);
      expect(pagination.scrapeWithPagination).toHaveBeenCalledTimes(2);
      expect(pagination.scrapeWithPagination).toHaveBeenCalledWith(
        'https://domain1.com/jobs',
      );
      expect(pagination.scrapeWithPagination).toHaveBeenCalledWith(
        'https://domain2.com/jobs',
      );
    });

    it('should skip domains without endpoints', async () => {
      (endpoint.findEndpoint as jest.Mock)
        .mockResolvedValueOnce(['https://domain1.com/jobs'])
        .mockResolvedValueOnce(null);

      await service.scrapeMultiple([
        'https://domain1.com',
        'https://domain2.com',
      ]);

      expect(pagination.scrapeWithPagination).toHaveBeenCalledTimes(1);
      expect(pagination.scrapeWithPagination).toHaveBeenCalledWith(
        'https://domain1.com/jobs',
      );
      expect(logger.warn).toHaveBeenCalledWith(
        'No job listing URLs found. Skipping.',
        'https://domain2.com',
      );
    });

    it('should skip domains with empty endpoint array', async () => {
      (endpoint.findEndpoint as jest.Mock).mockResolvedValueOnce([]);

      await service.scrapeMultiple(['https://domain.com']);

      expect(pagination.scrapeWithPagination).not.toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledWith(
        'No job listing URLs found. Skipping.',
        'https://domain.com',
      );
    });

    it('should handle multiple endpoints per domain', async () => {
      (endpoint.findEndpoint as jest.Mock).mockResolvedValueOnce([
        'https://domain.com/careers',
        'https://domain.com/jobs',
      ]);

      await service.scrapeMultiple(['https://domain.com']);

      expect(pagination.scrapeWithPagination).toHaveBeenCalledTimes(2);
      expect(pagination.scrapeWithPagination).toHaveBeenCalledWith(
        'https://domain.com/careers',
      );
      expect(pagination.scrapeWithPagination).toHaveBeenCalledWith(
        'https://domain.com/jobs',
      );
    });

    it('should handle empty domain list', async () => {
      await service.scrapeMultiple([]);

      expect(endpoint.findEndpoint).not.toHaveBeenCalled();
      expect(pagination.scrapeWithPagination).not.toHaveBeenCalled();
    });

    it('should continue scraping other domains if one fails', async () => {
      (endpoint.findEndpoint as jest.Mock)
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce(['https://domain2.com/jobs']);

      await service.scrapeMultiple([
        'https://domain1.com',
        'https://domain2.com',
      ]);

      // Should still try to scrape domain2
      expect(pagination.scrapeWithPagination).toHaveBeenCalledWith(
        'https://domain2.com/jobs',
      );
    });

    it('should use Promise.allSettled for resilience', async () => {
      (endpoint.findEndpoint as jest.Mock)
        .mockResolvedValueOnce(['https://domain1.com/jobs'])
        .mockResolvedValueOnce(['https://domain2.com/jobs']);

      (pagination.scrapeWithPagination as jest.Mock)
        .mockRejectedValueOnce(new Error('Scrape failed'))
        .mockResolvedValueOnce(undefined);

      // Should not throw even if one domain fails
      await expect(
        service.scrapeMultiple(['https://domain1.com', 'https://domain2.com']),
      ).resolves.not.toThrow();

      expect(pagination.scrapeWithPagination).toHaveBeenCalledTimes(2);
    });

    it('should scrape single domain correctly', async () => {
      (endpoint.findEndpoint as jest.Mock).mockResolvedValueOnce([
        'https://single.com/jobs',
      ]);

      await service.scrapeMultiple(['https://single.com']);

      expect(endpoint.findEndpoint).toHaveBeenCalledWith('https://single.com');
      expect(pagination.scrapeWithPagination).toHaveBeenCalledWith(
        'https://single.com/jobs',
      );
    });
  });
});
