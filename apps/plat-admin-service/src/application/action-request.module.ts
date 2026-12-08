import { Module } from '@nestjs/common';

import { TypeOrmPersistenceModule } from '../infrastructure/persistence/typeorm/typeorm-persistence.module';
import { AuthModule } from '../infrastructure/auth/auth.module';
import { ActionRequestController } from '../presentation/action-request.controller';
import { ActionRequestService } from './services/action-request.service';

@Module({
  imports: [TypeOrmPersistenceModule, AuthModule],
  controllers: [ActionRequestController],
  providers: [ActionRequestService],
  exports: [ActionRequestService],
})
export class ActionRequestModule {}
