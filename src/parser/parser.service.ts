import { Injectable } from '@nestjs/common';
import { LoggerService } from '../common';
import {
  ParserStrategy,
  ParseResult,
  JsonParserStrategy,
  HtmlParserStrategy,
} from './strategies';

/**
 * Main parser service using the Strategy pattern.
 * Delegates parsing to appropriate strategy based on data type.
 */
@Injectable()
export class ParserService {
  private readonly strategies: ParserStrategy[];

  constructor(
    private readonly logger: LoggerService,
    private readonly jsonParser: JsonParserStrategy,
    private readonly htmlParser: HtmlParserStrategy,
  ) {
    // Order matters: first matching strategy wins
    this.strategies = [this.jsonParser, this.htmlParser];
  }

  /**
   * Parses raw data into job postings using the appropriate strategy.
   * @param domain - The domain being scraped
   * @param raw - The raw data (JSON array or HTML string)
   * @returns ParseResult with jobs and optional next page URL
   */
  parse(domain: string, raw: unknown): ParseResult {
    for (const strategy of this.strategies) {
      if (strategy.canParse(raw)) {
        const result = strategy.parse(domain, raw);
        this.logger.log(`Parsed ${result.jobs.length} jobs`, domain);
        return result;
      }
    }

    this.logger.warn(`Cannot parse: input is not an array or string`, domain);
    return { jobs: [], nextPageUrl: null };
  }
}
