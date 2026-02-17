import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DiscoveryService } from './discovery';
import { ScraperService } from './scraper';
import { LoggerService } from './common';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const logger = app.get(LoggerService);
  const discovery = app.get(DiscoveryService);
  const scraper = app.get(ScraperService);

  const domains = await discovery.discover();
  logger.log(`Discovered ${domains.length} domains. Starting scraping...`);

  await scraper.scrapeMultiple(domains);

  await app.close();
}

bootstrap();
