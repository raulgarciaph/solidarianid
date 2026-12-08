import {
  Inject,
  InternalServerErrorException,
  OnModuleInit,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { ClientGrpc } from '@nestjs/microservices';
import { Throttle } from '@nestjs/throttler';
import { firstValueFrom } from 'rxjs';
import { GqlThrottlerGuard, Public } from '@app/auth';
import { ADMIN_SERVICE_NAME } from '@app/proto';
import type { AdminServiceClient } from '@app/proto';
import { LoginInput } from './dto/login.input';
import { LoginPayload } from './dto/login.payload';
import { status } from '@grpc/grpc-js';

interface GrpcError extends Error {
  code: number;
  details: string;
}

@Resolver()
export class AuthResolver implements OnModuleInit {
  private adminService!: AdminServiceClient;

  constructor(@Inject('ADMIN_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.adminService =
      this.client.getService<AdminServiceClient>(ADMIN_SERVICE_NAME);
  }

  @Query(() => String)
  ping(): string {
    return 'pong';
  }

  @Public()
  @UseGuards(GqlThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Mutation(() => LoginPayload)
  async login(@Args('input') input: LoginInput): Promise<LoginPayload> {
    try {
      const response = await firstValueFrom(
        this.adminService.login({
          email: input.email,
          password: input.password,
        }),
      );

      return {
        accessToken: response.accessToken,
        user: response.user,
      };
    } catch (error: unknown) {
      const grpcError = error as GrpcError;

      // gRPC UNAUTHENTICATED = 16
      if (grpcError.code === Number(status.UNAUTHENTICATED)) {
        throw new UnauthorizedException('Credenciales inválidas');
      }

      throw new InternalServerErrorException(
        'Error al conectar con el servicio de autenticación',
      );
    }
  }
}
