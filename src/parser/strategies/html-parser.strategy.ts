import { Injectable } from '@nestjs/common';
import * as cheerio from 'cheerio';
import { JobPosting } from '../interfaces/job.interface';
import { ParserStrategy, ParseResult } from './parser.strategy';

/**
 * Precompiled regex patterns for metadata extraction.
 */
const PATTERNS = {
  posted: /^Posted\s*/i,
  applyBy: /^Apply by\s*/i,
  refNumber: /^Ref\s*#?/i,
} as const;

type CheerioRoot = ReturnType<typeof cheerio.load>;

/**
 * Parser strategy for HTML responses.
 * Handles Avature career page HTML structures.
 */
@Injectable()
export class HtmlParserStrategy implements ParserStrategy {
  canParse(data: unknown): boolean {
    return typeof data === 'string';
  }

  parse(domain: string, data: unknown): ParseResult {
    const html = data as string;
    const $ = cheerio.load(html);
    const jobs: JobPosting[] = [];

    $('article.article--result').each((_, element) => {
      const job = this.parseJobArticle($, element);
      if (job) {
        jobs.push(job);
      }
    });

    const nextPageUrl = this.extractNextPageUrl($);
    return { jobs, nextPageUrl };
  }

  private parseJobArticle(
    $: CheerioRoot,
    element: cheerio.Element,
  ): JobPosting | null {
    const $element = $(element);

    const jobTitle = $element.find('.article__header__text__title a').text().trim();
    const applicationUrl = $element.find('.article__header__text__title a').attr('href');

    if (!jobTitle || !applicationUrl) {
      return null;
    }

    const jobDescription = $element.find('.article__content').text().trim();
    const id = applicationUrl.split('/').pop() ?? '';

    // Extract metadata
    const metadata = this.extractMetadata($element);

    // Extract domain from application URL
    let jobDomain = '';
    try {
      jobDomain = new URL(applicationUrl).hostname;
    } catch {
      jobDomain = '';
    }

    return {
      id,
      domain: jobDomain,
      jobTitle,
      jobDescription,
      applicationUrl,
      metadata,
      scrapedAt: new Date().toISOString(),
    };
  }

  private extractMetadata($element: cheerio.Cheerio): JobPosting['metadata'] {
    const location = $element.find('.list-item-location').text().trim() || undefined;
    const datePosted =
      $element
        .find('.list-item-posted')
        .text()
        .trim()
        .replace(PATTERNS.posted, '') || undefined;
    const closingDate =
      $element
        .find('.list-item-closingDate')
        .text()
        .trim()
        .replace(PATTERNS.applyBy, '') || undefined;
    const contractType = $element.find('.list-item-contractType').text().trim() || undefined;
    const refNumber =
      $element
        .find('.list-item-ref')
        .text()
        .trim()
        .replace(PATTERNS.refNumber, '') || undefined;
    const legalEntity = $element.find('.list-item-legalEntity').text().trim() || undefined;

    // Extract department from second subtitle div (UCLA Health pattern)
    const department = this.extractDepartment($element);

    return {
      location,
      datePosted,
      closingDate,
      contractType,
      department,
      refNumber,
      legalEntity,
    };
  }

  private extractDepartment($element: cheerio.Cheerio): string | undefined {
    const subtitles = $element.find('.article__header__text__subtitle');
    if (subtitles.length > 1) {
      const secondSubtitle = subtitles.eq(1).text().trim();
      // Only use if it doesn't contain metadata spans
      if (secondSubtitle && !subtitles.eq(1).find('span').length) {
        return secondSubtitle;
      }
    }
    return undefined;
  }

  private extractNextPageUrl($: CheerioRoot): string | null {
    const href = $('.paginationNextLink').attr('href');
    return href || null;
  }
}
