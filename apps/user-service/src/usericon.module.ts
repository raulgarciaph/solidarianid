import { Module } from '@nestjs/common';
import { UserFeatureModule } from './userfeature.module';
import {
  UserIconAdminController,
  UserIconController,
} from './presentation/controllers/userIcon.controller';
import { UserIconService } from './application/services/userIcon.service';
import {
  UserIconRedisRepository,
  UserIconRepository,
} from './infrastructure/repositories/userIconRedisRepository';

// UserIconModule
@Module({
  imports: [UserFeatureModule], // needs UserService in controller
  controllers: [UserIconController, UserIconAdminController],
  providers: [
    UserIconService,
    { provide: UserIconRepository, useClass: UserIconRedisRepository },
  ],
  exports: [UserIconService, UserIconRepository],
})
export class UserIconModule {}
