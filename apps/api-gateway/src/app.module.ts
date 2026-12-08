import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthGatewayModule } from './auth/auth-gateway.module';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { GqlThrottlerGuard, GrpcMetadataInterceptor } from '@app/auth';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { Request } from 'express';
import { ThrottlerModule } from '@nestjs/throttler';
import { GqlJwtAuthGuard } from '@app/auth/guards/gql-jwt-auth.guard';
import { CommunityGatewayModule } from './community/community-gateway.module';
import { UserGatewayModule } from './user/user-gateway.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath:
        process.env.NODE_ENV === 'production' ? '.env' : '.env.development',
    }),

    AuthGatewayModule,
    UserGatewayModule,
    CommunityGatewayModule,
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'apps/api-gateway/src/schema.gql'),
      sortSchema: true,
      graphiql: true,
      introspection: true,
      subscriptions: {
        'graphql-ws': true,
      },
      // Extrae la petición HTTP y la inyecta en el contexto GraphQL
      context: ({ req }: { req: Request }) => ({ req }),
    }),

    // Límite general: 100 req/min. Endpoints sensibles (login) aplican @Throttle específico más restrictivo.
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
  ],
  providers: [
    // Interceptor gRPC
    { provide: APP_INTERCEPTOR, useClass: GrpcMetadataInterceptor },
    { provide: APP_GUARD, useClass: GqlThrottlerGuard },
    { provide: APP_GUARD, useClass: GqlJwtAuthGuard },
  ],
})
export class AppModule {}
