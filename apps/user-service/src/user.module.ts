import { Module } from '@nestjs/common';
import { UserFeatureModule } from './userfeature.module';
import { PasswordModule } from './password.module';
import { UserIconModule } from './usericon.module';
import { UserController } from './presentation/controllers/user.controller';
import { UserGrpcController } from './presentation/controllers/user.grpc.controller';
import { UserResolver } from './presentation/resolvers/user.resolver';

@Module({
  controllers: [UserController, UserGrpcController],
  imports: [UserFeatureModule, PasswordModule, UserIconModule],
  providers: [UserResolver],
  exports: [UserFeatureModule, PasswordModule, UserIconModule],
})
export class UserModule {}
