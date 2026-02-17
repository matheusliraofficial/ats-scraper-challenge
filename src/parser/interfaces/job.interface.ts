export interface JobMetadata {
  /*
  * @description The location of the job
  * @example "London, UK"
  * @type {string}
  */
  location?: string;

  /*
  * @description The department of the job
  * @example "Engineering"
  * @type {string}
  */
  department?: string;

  /*
  * @description The date the job was posted
  * @example "2026-01-01"
  * @type {string}
  */
  datePosted?: string;

  /*
  * @description The employment type of the job
  * @example "Full-time"
  * @type {string}
  */
  employmentType?: string;

  /*
  * @description The application closing/deadline date
  * @example "26-Feb-2026"
  * @type {string}
  */
  closingDate?: string;

  /*
  * @description The contract type (Temporary, Permanent, etc.)
  * @example "Permanent"
  * @type {string}
  */
  contractType?: string;

  /*
  * @description The reference number for the job
  * @example "28731"
  * @type {string}
  */
  refNumber?: string;

  /*
  * @description The legal entity or company name
  * @example "Tesco UK"
  * @type {string}
  */
  legalEntity?: string;

  /*
  * @description Additional metadata about the job
  * @type {Record<string, unknown>}
  */
  [key: string]: unknown;
}

export interface JobPosting {
  /*
  * @description The ID of the job
  * @example "123456"
  * @type {string}
  */
  id: string;

  /*
  * @description The domain of the job
  * @example "https://www.example.com"
  * @type {string}
  */
  domain: string;

  /*
  * @description The title of the job
  * @example "Software Engineer"
  * @type {string}
  */
  jobTitle: string;

  /*
  * @description The description of the job
  * @example "This is a description of the job"
  * @type {string}
  */
  jobDescription: string;

  /*
  * @description The URL of the job application
  * @example "https://www.example.com/apply"
  * @type {string}
  */  
  applicationUrl: string;

  /*
  * @description The metadata of the job
  * @type {JobMetadata}
  */
  metadata: JobMetadata;

  /*
  * @description The date the job was scraped
  * @example "2026-01-01"
  * @type {string}
  */
  scrapedAt: string;
}
