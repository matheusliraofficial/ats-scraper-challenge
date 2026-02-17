import { Module, Global } from '@nestjs/common';
import { ConcurrencyService } from './concurrency.service';

@Global() // Makes it globally injectable without repeated imports
@Module({
  providers: [ConcurrencyService],
  exports: [ConcurrencyService],
})
export class ConcurrencyModule {}
