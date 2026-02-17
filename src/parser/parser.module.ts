import { Module } from '@nestjs/common';
import { ParserService } from './parser.service';
import { JsonParserStrategy } from './strategies/json-parser.strategy';
import { HtmlParserStrategy } from './strategies/html-parser.strategy';

@Module({
  providers: [ParserService, JsonParserStrategy, HtmlParserStrategy],
  exports: [ParserService],
})
export class ParserModule {}
