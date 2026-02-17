import { Test, TestingModule } from '@nestjs/testing';
import { DiscoveryService } from './discovery.service';
import { LoggerService } from '../common';
import * as fs from 'fs/promises';

// Mock fs/promises
jest.mock('fs/promises');
const mockFs = fs as jest.Mocked<typeof fs>;

// Mock the promises-limit.util module
jest.mock('../common/utils/promises-limit.util', () => ({
  promisesLimit: () => {
    return <T>(task: () => Promise<T>) => task();
  },
}));

// Mock global fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('DiscoveryService', () => {
  let service: DiscoveryService;
  let logger: LoggerService;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Default mock implementations
    mockFs.readFile.mockRejectedValue(new Error('ENOENT'));
    mockFs.mkdir.mockResolvedValue(undefined);
    mockFs.writeFile.mockResolvedValue(undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DiscoveryService,
        {
          provide: LoggerService,
          useValue: {
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            discoveryStats: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<DiscoveryService>(DiscoveryService);
    logger = module.get<LoggerService>(LoggerService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('discover', () => {
    beforeEach(() => {
      // Default: no starter pack, empty crt.sh response
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve([]),
      });
    });

    it('should return discovered domains from crt.sh', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve([
              { name_value: 'example.avature.net' },
              { name_value: 'test.avature.net' },
            ]),
        })
        .mockResolvedValue({
          ok: true,
          status: 200,
        });

      const result = await service.discover();

      expect(result).toContain('https://example.avature.net');
      expect(result).toContain('https://test.avature.net');
    });

    it('should load and validate starter pack URLs', async () => {
      const starterPackContent = `
# Comments should be ignored
https://company1.avature.net
https://company2.avature.net
# Another comment
`;
      mockFs.readFile.mockResolvedValueOnce(starterPackContent);

      // crt.sh returns empty
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([]),
      });

      // Validation requests
      mockFetch
        .mockResolvedValueOnce({ ok: true, status: 200 })
        .mockResolvedValueOnce({ ok: true, status: 200 });

      const result = await service.discover();

      expect(result).toContain('https://company1.avature.net');
      expect(result).toContain('https://company2.avature.net');
    });

    it('should filter out invalid tenant URLs', async () => {
      const starterPackContent = `
https://valid.avature.net
https://invalid.avature.net
`;
      mockFs.readFile.mockResolvedValueOnce(starterPackContent);

      // crt.sh returns empty
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([]),
      });

      // Validation: first succeeds, second fails
      mockFetch
        .mockResolvedValueOnce({ ok: true, status: 200 })
        .mockResolvedValueOnce({ ok: false, status: 404 });

      const result = await service.discover();

      expect(result).toContain('https://valid.avature.net');
      expect(result).not.toContain('https://invalid.avature.net');
    });

    it('should filter out wildcard domains from crt.sh', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve([
            { name_value: '*.avature.net' },
            { name_value: 'valid.avature.net' },
          ]),
      });

      // Validation
      mockFetch.mockResolvedValueOnce({ ok: true, status: 200 });

      const result = await service.discover();

      expect(result).not.toContain('https://*.avature.net');
      expect(result).toContain('https://valid.avature.net');
    });

    it('should deduplicate domains from multiple sources', async () => {
      const starterPackContent = 'https://duplicate.avature.net';
      mockFs.readFile.mockResolvedValueOnce(starterPackContent);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([{ name_value: 'duplicate.avature.net' }]),
      });

      // Both crt.sh and starter pack validation
      mockFetch.mockResolvedValue({ ok: true, status: 200 });

      const result = await service.discover();

      const duplicateCount = result.filter(
        (d) => d === 'https://duplicate.avature.net',
      ).length;
      expect(duplicateCount).toBe(1);
    });

    it('should handle crt.sh fetch errors gracefully', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await service.discover();

      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('Error fetching from crt.sh'),
      );
      expect(result).toEqual([]);
    });

    it('should handle missing starter pack file gracefully', async () => {
      mockFs.readFile.mockRejectedValueOnce(new Error('ENOENT'));
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([]),
      });

      const result = await service.discover();

      expect(logger.log).toHaveBeenCalledWith(
        'No starter pack file found, using only crt.sh discovery',
      );
      expect(result).toEqual([]);
    });

    it('should persist discovered domains to file', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([{ name_value: 'test.avature.net' }]),
      });
      mockFetch.mockResolvedValueOnce({ ok: true, status: 200 });

      await service.discover();

      expect(mockFs.mkdir).toHaveBeenCalled();
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        expect.stringContaining('domains.txt'),
        expect.stringContaining('https://test.avature.net'),
        'utf-8',
      );
    });

    it('should log discovery statistics', async () => {
      const starterPackContent = 'https://starter.avature.net';
      mockFs.readFile.mockResolvedValueOnce(starterPackContent);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([{ name_value: 'crtsh.avature.net' }]),
      });

      mockFetch.mockResolvedValue({ ok: true, status: 200 });

      await service.discover();

      expect(logger.discoveryStats).toHaveBeenCalledWith(
        'Loaded from starter pack',
        1,
      );
      expect(logger.discoveryStats).toHaveBeenCalledWith(
        'Discovered from crt.sh',
        expect.any(Number),
      );
      expect(logger.discoveryStats).toHaveBeenCalledWith(
        'Total unique domains',
        expect.any(Number),
      );
    });

    it('should normalize domains without protocol', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([{ name_value: 'noprotocol.avature.net' }]),
      });
      mockFetch.mockResolvedValueOnce({ ok: true, status: 200 });

      const result = await service.discover();

      expect(result).toContain('https://noprotocol.avature.net');
    });

    it('should handle domains with multiple subdomains in crt.sh response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve([{ name_value: 'sub1.avature.net\nsub2.avature.net' }]),
      });

      mockFetch
        .mockResolvedValueOnce({ ok: true, status: 200 })
        .mockResolvedValueOnce({ ok: true, status: 200 });

      const result = await service.discover();

      expect(result).toContain('https://sub1.avature.net');
      expect(result).toContain('https://sub2.avature.net');
    });

    it('should handle validation errors for individual domains', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([{ name_value: 'error.avature.net' }]),
      });

      mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

      const result = await service.discover();

      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('Error checking'),
      );
      expect(result).not.toContain('https://error.avature.net');
    });
  });
});
