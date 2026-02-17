# ATS Scraper

A NestJS-based job scraper for Avature Applicant Tracking System (ATS) career sites. Discovers Avature-hosted career portals and extracts job postings with full pagination support.

## Features

- **Domain Discovery** - Automatically discovers Avature career sites using Certificate Transparency logs (crt.sh)
- **Starter Pack Support** - Load known domains from a starter pack file
- **Multi-Format Parsing** - Handles both JSON API responses and HTML pages using the Strategy pattern
- **Pagination** - Follows pagination links to scrape all available jobs
- **Concurrency Control** - Global and per-domain rate limiting to avoid overwhelming servers
- **Retry Logic** - Exponential backoff with jitter for failed requests
- **Deduplication** - Prevents duplicate job entries across scraping sessions

## Installation

```bash
npm install
```

## Usage

```bash
# Development
npm run start

# Watch mode
npm run start:dev

# Production
npm run build
npm run start:prod
```

## Configuration

Configuration is centralized in `src/common/config.ts`:

| Setting | Default | Description |
|---------|---------|-------------|
| `scraper.maxPages` | 500 | Maximum pages to scrape per job listing |
| `scraper.timeout` | 15000 | Request timeout in milliseconds |
| `concurrency.globalLimit` | 50 | Global concurrent request limit |
| `concurrency.perDomainLimit` | 5 | Per-domain concurrent request limit |
| `concurrency.maxRetries` | 4 | Maximum retry attempts |
| `discovery.validationConcurrency` | 10 | Concurrent domain validation limit |

## Input/Output

### Input
- `input/starter-pack.txt` - Optional list of known Avature domains (one per line, comments start with `#`)

### Output
- `output/jobs.json` - Scraped job postings in JSON format
- `output/domains.txt` - Discovered and validated domains

## Project Structure

```
src/
├── app.module.ts
├── main.ts
├── common/                         # Shared resources
│   ├── index.ts                    # Barrel export
│   ├── common.module.ts
│   ├── config.ts                   # Centralized configuration
│   ├── constants/
│   │   └── browser-headers.const.ts
│   ├── services/
│   │   └── logger.service.ts       # Centralized logging
│   └── utils/
│       ├── promises-limit.util.ts  # Concurrency wrapper
│       ├── retry.util.ts           # Exponential backoff
│       └── url.util.ts             # URL normalization
├── concurrency/                    # Rate limiting module
│   ├── concurrency.module.ts
│   └── concurrency.service.ts
├── discovery/                      # Domain discovery module
│   ├── discovery.module.ts
│   ├── discovery.service.ts
│   └── interfaces/
│       └── crt-sh-response.interface.ts
├── output/                         # File output module
│   ├── output.module.ts
│   └── output.service.ts
├── parser/                         # Parsing module (Strategy pattern)
│   ├── parser.module.ts
│   ├── parser.service.ts
│   ├── interfaces/
│   │   └── job.interface.ts
│   └── strategies/
│       ├── parser.strategy.ts      # Strategy interface
│       ├── json-parser.strategy.ts # JSON array parsing
│       └── html-parser.strategy.ts # HTML/Cheerio parsing
└── scraper/                        # Core scraping module
    ├── scraper.module.ts
    ├── scraper.service.ts          # Orchestration
    ├── endpoint.service.ts         # Endpoint discovery
    └── pagination.service.ts       # Pagination handling
```

## Architecture

### Design Patterns

- **Strategy Pattern** - Parser strategies for different content types (JSON/HTML)
- **Dependency Injection** - NestJS DI container for loose coupling
- **Single Responsibility** - Each service has a focused purpose

### Principles

- **SOLID** - Single responsibility, dependency inversion
- **DRY** - Shared constants, utilities, and services
- **Clean Architecture** - Feature-based module organization

## Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:cov

# Watch mode
npm run test:watch
```

**Test Coverage:** 84%+ across 150 test cases

## How It Works

1. **Discovery Phase**
   - Queries crt.sh for `*.avature.net` subdomains
   - Loads additional domains from starter pack file
   - Validates each domain by checking for career endpoints

2. **Endpoint Detection**
   - Probes common Avature URL patterns (`/careers/SearchJobs`, `/jobs`, etc.)
   - Follows redirects to find the actual job listing page
   - Supports both HTML pages and JSON API endpoints

3. **Scraping Phase**
   - Fetches job listing pages with rate limiting
   - Parses jobs using appropriate strategy (JSON or HTML)
   - Follows pagination links until exhausted
   - Deduplicates and persists jobs to disk

## Job Data Schema

```typescript
interface JobPosting {
  id: string;
  domain: string;
  jobTitle: string;
  jobDescription: string;
  applicationUrl: string;
  metadata: {
    location?: string;
    department?: string;
    datePosted?: string;
    employmentType?: string;
    closingDate?: string;
    contractType?: string;
    refNumber?: string;
    legalEntity?: string;
  };
  scrapedAt: string;
}
```

## License

MIT
