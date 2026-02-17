import { Module } from '@nestjs/common';
import { CommonModule } from './common/common.module';
import { DiscoveryModule } from './discovery/discovery.module';
import { ScraperModule } from './scraper/scraper.module';
import { ParserModule } from './parser/parser.module';
import { ConcurrencyModule } from './concurrency/concurrency.module';
import { OutputModule } from './output/output.module';

@Module({
  imports: [
    CommonModule, // Global logger service
    ConcurrencyModule,
    DiscoveryModule,
    ParserModule,
    ScraperModule,
    OutputModule,
  ],
})
export class AppModule {}
