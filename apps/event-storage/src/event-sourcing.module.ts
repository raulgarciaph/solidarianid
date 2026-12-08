import { Module } from '@nestjs/common';
import { KurrentDBClient } from '@kurrent/kurrentdb-client';
import { EventSourcingService } from './application/services/event-sourcing.service';
import { RollbackService } from './application/services/rollback.service';
import { EventSourcingController } from './presentation/controllers/event-sourcing.controller';

@Module({
  providers: [
    {
      provide: 'EVENT_STORE',
      useFactory: () => {
        const connectionString =
          process.env.EVENT_STORE_URL || 'kurrentdb://localhost:2113?tls=false';
        const client = KurrentDBClient.connectionString(connectionString);
        return client;
      },
    },
    EventSourcingService,
    RollbackService,
  ],
  controllers: [EventSourcingController],
  exports: ['EVENT_STORE', EventSourcingService, RollbackService],
})
export class EventSourcingModule {}
