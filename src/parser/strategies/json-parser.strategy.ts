import { Injectable } from '@nestjs/common';
import { JobPosting } from '../interfaces/job.interface';
import { ParserStrategy, ParseResult } from './parser.strategy';

interface RawJobData {
  id?: string;
  jobId?: string;
  requisitionId?: string;
  title?: string;
  jobTitle?: string;
  description?: string;
  applyUrl?: string;
  url?: string;
  location?: string;
  department?: string;
  datePosted?: string;
}

/**
 * Parser strategy for JSON array responses.
 * Handles API responses that return job data as JSON arrays.
 */
@Injectable()
export class JsonParserStrategy implements ParserStrategy {
  canParse(data: unknown): boolean {
    return Array.isArray(data);
  }

  parse(domain: string, data: unknown): ParseResult {
    const raw = data as RawJobData[];

    const jobs: JobPosting[] = raw.map((job) => ({
      id: job.id || job.jobId || job.requisitionId || '',
      domain,
      jobTitle: job.title || job.jobTitle || '',
      jobDescription: job.description ?? '',
      applicationUrl: job.applyUrl || job.url || '',
      metadata: {
        location: job.location,
        department: job.department,
        datePosted: job.datePosted,
      },
      scrapedAt: new Date().toISOString(),
    }));

    return { jobs, nextPageUrl: null };
  }
}
