import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { PassportModule } from '@nestjs/passport';
import {
  ADMIN_PACKAGE_NAME,
  ADMIN_PROTO_PATH,
  USER_PACKAGE_NAME,
  USER_PROTO_PATH,
} from '@app/proto';
import { AuthResolver } from './auth.resolver';
import { JwtStrategy } from './jwt.strategy';
import { GoogleStrategy } from './google.strategy';
import { GoogleAuthController } from './google-auth.controller';

@Module({
  imports: [
    ConfigModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const secret = configService.get<string>('JWT_SECRET');
        if (!secret || secret.length < 32) {
          throw new Error(
            'JWT_SECRET no está definido o es demasiado corto (mínimo 32 caracteres)',
          );
        }
        return { secret };
      },
    }),
    ClientsModule.registerAsync([
      {
        name: 'ADMIN_PACKAGE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            url: configService.get<string>('ADMIN_GRPC_URL', 'localhost:5000'),
            package: ADMIN_PACKAGE_NAME,
            protoPath: ADMIN_PROTO_PATH,
          },
        }),
      },
      {
        name: 'USER_PACKAGE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            url: configService.get<string>('USER_GRPC_URL', 'localhost:5001'),
            package: USER_PACKAGE_NAME,
            protoPath: USER_PROTO_PATH,
          },
        }),
      },
    ]),
  ],
  controllers: [GoogleAuthController],
  providers: [JwtStrategy, AuthResolver, GoogleStrategy],
  exports: [PassportModule, JwtModule, JwtStrategy],
})
// GqlJwtAuthGuard is registered globally (APP_GUARD) — all resolvers require a valid JWT by default.
// Use @Public() to skip auth. For role-based access, apply per-resolver:
//   @UseGuards(RolesGuard) @Roles(UserRole.ADMIN) @Mutation(...) protectedOp() {}
// Do NOT register RolesGuard as APP_GUARD — it would block resolvers without @Roles().
// JwtModule here is for token verification only; tokens are signed by plat-admin-service.
export class AuthGatewayModule {}
