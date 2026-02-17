import { Module } from '@nestjs/common';
import { ScraperService } from './scraper.service';
import { EndpointService } from './endpoint.service';
import { PaginationService } from './pagination.service';
import { ParserModule } from '../parser/parser.module';
import { OutputModule } from '../output/output.module';

@Module({
  imports: [ParserModule, OutputModule],
  providers: [ScraperService, EndpointService, PaginationService],
  exports: [ScraperService],
})
export class ScraperModule {}
