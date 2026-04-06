// Öğrenci: Eylül - 2021XXX
import { Module } from '@nestjs/common';
import { EventResolver } from './event.resolver';

@Module({
  providers: [EventResolver],
})
export class EventGraphqlModule {}
