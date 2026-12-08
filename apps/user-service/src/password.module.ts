import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PasswordService } from './application/services/password.service';
import { PasswordEntity } from './infrastructure/entities/password.entity';
// PasswordModule
@Module({
  imports: [TypeOrmModule.forFeature([PasswordEntity])],
  providers: [PasswordService],
  exports: [PasswordService],
})
export class PasswordModule {}
