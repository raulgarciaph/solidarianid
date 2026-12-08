import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { TypeOrmPersistenceModule } from '../persistence/typeorm/typeorm-persistence.module';
import { AdminJwtStrategy } from './admin-jwt.strategy';

@Module({
  imports: [
    TypeOrmPersistenceModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const secret = configService.get<string>('JWT_SECRET');
        if (!secret) {
          throw new Error('JWT_SECRET environment variable is not defined');
        }
        return {
          global: true,
          secret: secret,
          signOptions: {
            expiresIn: (configService.get<string>('JWT_EXPIRATION') ??
              '24h') as any,
          },
        };
      },
    }),
  ],
  providers: [AdminJwtStrategy],
  exports: [PassportModule, JwtModule],
})
export class AuthModule {}
