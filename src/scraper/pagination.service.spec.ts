import { Test, TestingModule } from '@nestjs/testing';
import { PaginationService } from './pagination.service';
import { ConcurrencyService } from '../concurrency';
import { ParserService } from '../parser';
import { OutputService } from '../output';
import { LoggerService } from '../common';

// Mock the promises-limit.util module
jest.mock('../common/utils/promises-limit.util', () => ({
  promisesLimit: () => {
    return <T>(task: () => Promise<T>) => task();
  },
}));

// Mock axios
jest.mock('axios', () => ({
  get: jest.fn(),
  isAxiosError: (error: unknown) => {
    return error && typeof error === 'object' && 'isAxiosError' in error;
  },
}));

import axios from 'axios';

const mockAxios = axios as jest.Mocked<typeof axios>;

describe('PaginationService', () => {
  let service: PaginationService;
  let concurrency: ConcurrencyService;
  let parser: ParserService;
  let output: OutputService;
  let logger: LoggerService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaginationService,
        {
          provide: ConcurrencyService,
          useValue: {
            execute: jest.fn().mockImplementation((domain, task) => task()),
          },
        },
        {
          provide: ParserService,
          useValue: {
            parse: jest.fn(),
          },
        },
        {
          provide: OutputService,
          useValue: {
            write: jest.fn(),
          },
        },
        {
          provide: LoggerService,
          useValue: {
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            scrapeProgress: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<PaginationService>(PaginationService);
    concurrency = module.get<ConcurrencyService>(ConcurrencyService);
    parser = module.get<ParserService>(ParserService);
    output = module.get<OutputService>(OutputService);
    logger = module.get<LoggerService>(LoggerService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('scrapeWithPagination', () => {
    it('should scrape single page when no next page URL', async () => {
      mockAxios.get.mockResolvedValueOnce({
        data: '<html>jobs</html>',
      });

      (parser.parse as jest.Mock).mockReturnValueOnce({
        jobs: [{ id: '1', jobTitle: 'Job 1' }],
        nextPageUrl: null,
      });

      await service.scrapeWithPagination('https://example.com/jobs');

      expect(mockAxios.get).toHaveBeenCalledTimes(1);
      expect(output.write).toHaveBeenCalledWith([{ id: '1', jobTitle: 'Job 1' }]);
      expect(logger.scrapeProgress).toHaveBeenCalledWith(
        'example.com',
        1,
        1,
        'https://example.com/jobs',
      );
    });

    it('should follow pagination links', async () => {
      mockAxios.get
        .mockResolvedValueOnce({ data: 'page1' })
        .mockResolvedValueOnce({ data: 'page2' })
        .mockResolvedValueOnce({ data: 'page3' });

      (parser.parse as jest.Mock)
        .mockReturnValueOnce({
          jobs: [{ id: '1' }],
          nextPageUrl: '/jobs?page=2',
        })
        .mockReturnValueOnce({
          jobs: [{ id: '2' }],
          nextPageUrl: '/jobs?page=3',
        })
        .mockReturnValueOnce({
          jobs: [{ id: '3' }],
          nextPageUrl: null,
        });

      await service.scrapeWithPagination('https://example.com/jobs');

      expect(mockAxios.get).toHaveBeenCalledTimes(3);
      expect(output.write).toHaveBeenCalledTimes(3);
    });

    it('should resolve relative next page URLs', async () => {
      mockAxios.get
        .mockResolvedValueOnce({ data: 'page1' })
        .mockResolvedValueOnce({ data: 'page2' });

      (parser.parse as jest.Mock)
        .mockReturnValueOnce({
          jobs: [{ id: '1' }],
          nextPageUrl: '/jobs?page=2',
        })
        .mockReturnValueOnce({
          jobs: [],
          nextPageUrl: null,
        });

      await service.scrapeWithPagination('https://example.com/jobs');

      expect(mockAxios.get).toHaveBeenNthCalledWith(
        2,
        'https://example.com/jobs?page=2',
        expect.any(Object),
      );
    });

    it('should stop pagination when no jobs found on first page', async () => {
      mockAxios.get.mockResolvedValueOnce({ data: 'empty' });

      (parser.parse as jest.Mock).mockReturnValueOnce({
        jobs: [],
        nextPageUrl: '/jobs?page=2',
      });

      await service.scrapeWithPagination('https://example.com/jobs');

      expect(mockAxios.get).toHaveBeenCalledTimes(1);
      expect(output.write).not.toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('No jobs found'),
        'example.com',
      );
    });

    it('should use concurrency service for rate limiting', async () => {
      mockAxios.get.mockResolvedValueOnce({ data: 'jobs' });

      (parser.parse as jest.Mock).mockReturnValueOnce({
        jobs: [{ id: '1' }],
        nextPageUrl: null,
      });

      await service.scrapeWithPagination('https://example.com/jobs');

      expect(concurrency.execute).toHaveBeenCalledWith(
        'example.com',
        expect.any(Function),
      );
    });

    it('should handle 403 errors gracefully', async () => {
      const axiosError = {
        isAxiosError: true,
        response: { status: 403 },
        message: 'Forbidden',
      };
      mockAxios.get.mockRejectedValueOnce(axiosError);

      await service.scrapeWithPagination('https://example.com/jobs');

      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('403'),
        'example.com',
      );
    });

    it('should handle 404 errors gracefully', async () => {
      const axiosError = {
        isAxiosError: true,
        response: { status: 404 },
        message: 'Not found',
      };
      mockAxios.get.mockRejectedValueOnce(axiosError);

      await service.scrapeWithPagination('https://example.com/jobs');

      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('404'),
        'example.com',
      );
    });

    it('should handle 406 errors gracefully', async () => {
      const axiosError = {
        isAxiosError: true,
        response: { status: 406 },
        message: 'Not acceptable',
      };
      mockAxios.get.mockRejectedValueOnce(axiosError);

      await service.scrapeWithPagination('https://example.com/jobs');

      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('406'),
        'example.com',
      );
    });

    it('should handle other errors and stop pagination', async () => {
      const axiosError = {
        isAxiosError: true,
        response: { status: 500 },
        message: 'Server error',
      };
      mockAxios.get.mockRejectedValueOnce(axiosError);

      await service.scrapeWithPagination('https://example.com/jobs');

      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('Server error'),
        undefined,
        'example.com',
      );
    });

    it('should handle non-axios errors', async () => {
      mockAxios.get.mockRejectedValueOnce(new Error('Unknown error'));

      await service.scrapeWithPagination('https://example.com/jobs');

      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('Unknown error'),
        undefined,
        'example.com',
      );
    });

    it('should log completion message', async () => {
      mockAxios.get.mockResolvedValueOnce({ data: 'jobs' });

      (parser.parse as jest.Mock).mockReturnValueOnce({
        jobs: [{ id: '1' }],
        nextPageUrl: null,
      });

      await service.scrapeWithPagination('https://example.com/jobs');

      expect(logger.log).toHaveBeenCalledWith(
        expect.stringContaining('Completed scraping'),
        'example.com',
      );
    });

    it('should include scraper headers in requests', async () => {
      mockAxios.get.mockResolvedValueOnce({ data: 'jobs' });

      (parser.parse as jest.Mock).mockReturnValueOnce({
        jobs: [],
        nextPageUrl: null,
      });

      await service.scrapeWithPagination('https://example.com/jobs');

      expect(mockAxios.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'User-Agent': expect.any(String),
            Accept: expect.any(String),
          }),
        }),
      );
    });

    it('should extract domain from URL correctly', async () => {
      mockAxios.get.mockResolvedValueOnce({ data: 'jobs' });

      (parser.parse as jest.Mock).mockReturnValueOnce({
        jobs: [{ id: '1' }],
        nextPageUrl: null,
      });

      await service.scrapeWithPagination('https://careers.avature.net/jobs/SearchJobs');

      expect(concurrency.execute).toHaveBeenCalledWith(
        'careers.avature.net',
        expect.any(Function),
      );
    });
  });
});
