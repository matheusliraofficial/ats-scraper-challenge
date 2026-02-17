import { Injectable } from '@nestjs/common';
import { writeFile, mkdir, readFile } from 'fs/promises';
import { join } from 'path';
import {
  promisesLimit,
  LoggerService,
  BROWSER_HEADERS,
  normalizeDomain,
  CONFIG,
} from '../common';
import { CrtShResponse } from './interfaces';

/**
 * Service for discovering Avature-hosted career sites.
 * Uses crt.sh Certificate Transparency and starter pack URLs.
 */
@Injectable()
export class DiscoveryService {
  private readonly outputPath = join(process.cwd(), 'output', 'domains.txt');
  private readonly starterPackPath = join(process.cwd(), 'input', 'starter-pack.txt');

  constructor(private readonly logger: LoggerService) {}

  /**
   * Discovers and validates Avature domains from multiple sources.
   * @returns Array of validated domain URLs
   */
  async discover(): Promise<string[]> {
    const starterPackUrls = await this.loadStarterPack();
    this.logger.discoveryStats('Loaded from starter pack', starterPackUrls.length);

    const crtShResponse = await this.searchAvatureDomains();
    const discoveredDomains = await this.extractSubdomains(crtShResponse);
    this.logger.discoveryStats('Discovered from crt.sh', discoveredDomains.length);

    const validatedStarterPack = await this.validateStarterPackUrls(starterPackUrls);
    this.logger.discoveryStats('Validated from starter pack', validatedStarterPack.length);

    const allDomains = [...discoveredDomains, ...validatedStarterPack];
    const unique = [...new Set(allDomains)];
    this.logger.discoveryStats('Total unique domains', unique.length);

    await this.persist(unique);

    return unique;
  }

  private async loadStarterPack(): Promise<string[]> {
    try {
      const content = await readFile(this.starterPackPath, 'utf-8');
      return content
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#'));
    } catch {
      this.logger.log('No starter pack file found, using only crt.sh discovery');
      return [];
    }
  }

  private async validateStarterPackUrls(urls: string[]): Promise<string[]> {
    const limit = promisesLimit(CONFIG.discovery.validationConcurrency);
    const validationPromises = urls.map((url) =>
      limit(async () => {
        const normalized = normalizeDomain(url);
        const isValid = await this.isValidTenant(normalized.replace(/^https?:\/\//, ''));
        return isValid ? normalized : null;
      }),
    );

    const results = await Promise.all(validationPromises);
    return results.filter((r): r is string => r !== null);
  }

  private async searchAvatureDomains(): Promise<CrtShResponse[]> {
    try {
      const res = await fetch(CONFIG.discovery.crtShUrl);
      return (await res.json()) as CrtShResponse[];
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Error fetching from crt.sh: ${message}`);
      return [];
    }
  }

  private async extractSubdomains(crtShResponse: CrtShResponse[]): Promise<string[]> {
    const limit = promisesLimit(CONFIG.discovery.validationConcurrency);
    const subdomainPromises = crtShResponse.flatMap((entry) => {
      const domains = entry.name_value.split('\n');
      return domains.map((domain) =>
        limit(async () => {
          if (domain.includes('*')) {
            return null;
          }
          const isValid = await this.isValidTenant(domain);
          return isValid ? normalizeDomain(domain) : null;
        }),
      );
    });

    const subdomains = await Promise.all(subdomainPromises);
    return subdomains.filter((s): s is string => s !== null);
  }

  private async isValidTenant(domain: string): Promise<boolean> {
    const normalized = normalizeDomain(domain);

    try {
      const res = await fetch(`${normalized}/careers`, {
        headers: BROWSER_HEADERS,
      });
      this.logger.log(`Checked ${normalized}: ${res.status}`);
      return res.status >= 200 && res.status < 400;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Error checking ${normalized}: ${message}`);
      return false;
    }
  }

  private async persist(domains: string[]) {
    await mkdir(join(process.cwd(), 'output'), { recursive: true });
    await writeFile(this.outputPath, domains.join('\n'), 'utf-8');
  }
}
