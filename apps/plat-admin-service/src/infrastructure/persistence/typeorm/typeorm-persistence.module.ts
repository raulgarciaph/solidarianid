import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminEntity } from './entities/admin.entity';
import { AdminTypeOrmRepository } from './repositories/admin-typeorm.repository';
import { CommunityRequestEntity } from './entities/community-request.entity';
import { CommunityRequestTypeOrmRepository } from './repositories/community-request-typeorm.repository';
import { CauseRequestTypeOrmRepository } from './repositories/cause-request-typeorm.repository';
import { CauseRequestEntity } from './entities/cause-request.entity';
import { ActionRequestEntity } from './entities/action-request.entity';
import { ActionRequestTypeOrmRepository } from './repositories/action-request-typeorm.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AdminEntity,
      CommunityRequestEntity,
      CauseRequestEntity,
      ActionRequestEntity,
    ]),
  ],
  providers: [
    {
      provide: 'AdminRepository',
      useClass: AdminTypeOrmRepository,
    },
    {
      provide: 'CommunityRequestRepository',
      useClass: CommunityRequestTypeOrmRepository,
    },
    {
      provide: 'CauseRequestRepository',
      useClass: CauseRequestTypeOrmRepository,
    },
    {
      provide: 'ActionRequestRepository',
      useClass: ActionRequestTypeOrmRepository,
    },
  ],
  exports: [
    'AdminRepository',
    'CommunityRequestRepository',
    'CauseRequestRepository',
    'ActionRequestRepository',
  ],
})
export class TypeOrmPersistenceModule {}
