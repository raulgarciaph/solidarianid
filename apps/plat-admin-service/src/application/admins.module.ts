import { Module } from '@nestjs/common';

import { TypeOrmPersistenceModule } from '../infrastructure/persistence/typeorm/typeorm-persistence.module';
import { AdminsController } from '../presentation/admins.controller';
import { AdminsService } from '../application/services/admins.service';
import { AdminJwtStrategy } from '../infrastructure/auth/admin-jwt.strategy';
import { AuthModule } from '../infrastructure/auth/auth.module';
import { BycryptPasswordHasher } from '../infrastructure/adapters/bcrypt-password-hasher.adapter';
import { AdminGrpcController } from '../presentation/admin.grpc.controller';

@Module({
  imports: [TypeOrmPersistenceModule, AuthModule],
  controllers: [AdminsController, AdminGrpcController],
  providers: [
    AdminsService,
    AdminJwtStrategy,
    {
      provide: 'PasswordHasher',
      useClass: BycryptPasswordHasher,
    },
  ],
})
export class AdminsModule {}
