import { Module } from '@nestjs/common';

import { TypeOrmPersistenceModule } from '../infrastructure/persistence/typeorm/typeorm-persistence.module';
import { AuthModule } from '../infrastructure/auth/auth.module';
import { CauseRequestService } from './services/cause-request.service';
import { CauseRequestController } from '../presentation/cause-request.controller';
import { KafkaService } from './services/kafka.service';
import { KafkaModule } from '../kafka.module';
import { CommunityRequestService } from './services/community-request.service';

@Module({
  imports: [TypeOrmPersistenceModule, AuthModule, KafkaModule],
  controllers: [CauseRequestController],
  providers: [CauseRequestService, CommunityRequestService],
  exports: [CauseRequestService],
})
export class CauseRequestModule {}
