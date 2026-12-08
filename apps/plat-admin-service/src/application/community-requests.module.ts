import { Module } from '@nestjs/common';

import { TypeOrmPersistenceModule } from '../infrastructure/persistence/typeorm/typeorm-persistence.module';
import { CommunityRequestController } from '../presentation/community-request.controller';
import { CommunityRequestService } from './services/community-request.service';
import { KafkaService } from './services/kafka.service';
import { AuthModule } from '../infrastructure/auth/auth.module';
import { KafkaModule } from '../kafka.module';
import { CauseRequestModule } from './cause-request.module';

@Module({
  imports: [
    TypeOrmPersistenceModule,
    AuthModule,
    KafkaModule,
    CauseRequestModule,
  ],
  controllers: [CommunityRequestController],
  providers: [CommunityRequestService],
})
export class CommunityRequestModule {}
