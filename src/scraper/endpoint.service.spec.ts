import { Test, TestingModule } from '@nestjs/testing';
import { EndpointService } from './endpoint.service';
import { LoggerService } from '../common';

// Mock global fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('EndpointService', () => {
  let service: EndpointService;
  let logger: LoggerService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EndpointService,
        {
          provide: LoggerService,
          useValue: {
            endpointFound: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<EndpointService>(EndpointService);
    logger = module.get<LoggerService>(LoggerService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findEndpoint', () => {
    it('should return endpoint URL when valid endpoint is found', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        url: 'https://example.avature.net/careers/SearchJobs',
        headers: new Map([['content-type', 'text/html']]),
      });

      const result = await service.findEndpoint('https://example.avature.net');

      expect(result).toEqual(['https://example.avature.net/careers/SearchJobs']);
      expect(logger.endpointFound).toHaveBeenCalled();
    });

    it('should return null when no valid endpoint is found', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
      });

      const result = await service.findEndpoint('https://example.avature.net');

      expect(result).toBeNull();
    });

    it('should try multiple endpoint patterns', async () => {
      // First few patterns fail
      mockFetch
        .mockResolvedValueOnce({ ok: false })
        .mockResolvedValueOnce({ ok: false })
        .mockResolvedValueOnce({
          ok: true,
          url: 'https://example.avature.net/jobs/SearchJobs',
          headers: new Map([['content-type', 'text/html']]),
        });

      const result = await service.findEndpoint('https://example.avature.net');

      expect(result).toEqual(['https://example.avature.net/jobs/SearchJobs']);
      expect(mockFetch).toHaveBeenCalledTimes(3);
    });

    it('should accept JSON content type', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        url: 'https://example.avature.net/api/jobs',
        headers: new Map([['content-type', 'application/json']]),
      });

      const result = await service.findEndpoint('https://example.avature.net');

      expect(result).toEqual(['https://example.avature.net/api/jobs']);
    });

    it('should skip endpoints with non-HTML/JSON content type', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          url: 'https://example.avature.net/careers',
          headers: new Map([['content-type', 'image/png']]),
        })
        .mockResolvedValueOnce({
          ok: true,
          url: 'https://example.avature.net/jobs',
          headers: new Map([['content-type', 'text/html']]),
        });

      const result = await service.findEndpoint('https://example.avature.net');

      expect(result).toEqual(['https://example.avature.net/jobs']);
    });

    it('should handle fetch errors gracefully', async () => {
      mockFetch
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          url: 'https://example.avature.net/careers',
          headers: new Map([['content-type', 'text/html']]),
        });

      const result = await service.findEndpoint('https://example.avature.net');

      expect(result).toEqual(['https://example.avature.net/careers']);
    });

    it('should deduplicate endpoints by normalized URL', async () => {
      // Both paths resolve to the same final URL
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          url: 'https://example.avature.net/careers/SearchJobs',
          headers: new Map([['content-type', 'text/html']]),
        })
        .mockResolvedValueOnce({
          ok: true,
          url: 'https://example.avature.net/careers/SearchJobs/', // Trailing slash
          headers: new Map([['content-type', 'text/html']]),
        });

      const result = await service.findEndpoint('https://example.avature.net');

      // Should return after first match
      expect(result).toHaveLength(1);
    });

    it('should use browser headers in requests', async () => {
      mockFetch.mockResolvedValue({ ok: false });

      await service.findEndpoint('https://example.avature.net');

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          redirect: 'follow',
          headers: expect.objectContaining({
            'User-Agent': expect.stringContaining('Mozilla'),
            Accept: expect.stringContaining('text/html'),
          }),
        }),
      );
    });

    it('should return first valid endpoint immediately', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        url: 'https://example.avature.net/careers/SearchJobs',
        headers: new Map([['content-type', 'text/html']]),
      });

      const result = await service.findEndpoint('https://example.avature.net');

      expect(result).toEqual(['https://example.avature.net/careers/SearchJobs']);
      // Should stop after finding first valid endpoint
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });
  });
});
