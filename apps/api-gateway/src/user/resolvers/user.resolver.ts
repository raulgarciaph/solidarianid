import {
  BadRequestException,
  ConflictException,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { ClientGrpc } from '@nestjs/microservices';
import { Throttle } from '@nestjs/throttler';
import { firstValueFrom } from 'rxjs';
import { status } from '@grpc/grpc-js';
import { GqlThrottlerGuard, GrpcMeta, Public } from '@app/auth';
import { USER_SERVICE_NAME } from '@app/proto';
import type { UserServiceClient, LoginResponse, UserProfile } from '@app/proto';
import type { Metadata } from '@grpc/grpc-js';
import { LoginInput } from '../../auth/dto/login.input';
import { UserType } from '../graphQL/user.type';
import { CreateUserInput } from '../graphQL/create-user.input';
import { UserLoginPayload } from '../graphQL/user-login.type';
import { UserNameType } from '../graphQL/user-name.type';
import { UpdateUserInput } from '../graphQL/update-user.input';

interface GrpcError extends Error {
  code: number;
  details: string;
}

@Resolver()
export class UserResolver implements OnModuleInit {
  private userService!: UserServiceClient;

  constructor(@Inject('USER_PACKAGE') private readonly client: ClientGrpc) {}

  private mapToUserType(user: UserProfile): UserType {
    const name: UserNameType = {
      name: user.name,
      surname: user.surname,
      surname2: user.surname2,
    };
    return {
      id: user.id,
      name,
      email: user.email,
      username: user.username,
      birthdate: user.birthdate,
      userIconUrl: user.userIconUrl,
    };
  }

  onModuleInit() {
    this.userService =
      this.client.getService<UserServiceClient>(USER_SERVICE_NAME);
  }

  @Public()
  @UseGuards(GqlThrottlerGuard)
  @Query(() => UserLoginPayload)
  async userLogin(@Args('input') input: LoginInput): Promise<UserLoginPayload> {
    let response: LoginResponse;

    try {
      response = await firstValueFrom(
        this.userService.login({
          email: input.email,
          password: input.password,
        }),
      );
    } catch (error: unknown) {
      const grpcError = error as GrpcError;

      if (grpcError.code === Number(status.UNAUTHENTICATED)) {
        throw new UnauthorizedException('Credenciales inválidas');
      }

      throw new InternalServerErrorException(
        'Error al conectar con el servicio de usuarios',
      );
    }

    return {
      accessToken: response.accessToken,
      user: this.mapToUserType(response.user),
    };
  }

  @Query(() => UserType)
  async me(@GrpcMeta() metadata: Metadata): Promise<UserType> {
    let user: UserProfile;

    try {
      user = await firstValueFrom(this.userService.me({}, metadata));
    } catch (error: unknown) {
      const grpcError = error as GrpcError;

      if (grpcError.code === Number(status.UNAUTHENTICATED)) {
        throw new UnauthorizedException('No autenticado');
      }
      if (grpcError.code === Number(status.NOT_FOUND)) {
        throw new NotFoundException('Usuario no encontrado');
      }

      throw new InternalServerErrorException(
        'Error al conectar con el servicio de usuarios',
      );
    }

    return this.mapToUserType(user);
  }

  @Public()
  @Mutation(() => UserLoginPayload, {
    name: 'createUser',
    description: 'Create a new user account',
  })
  async createUser(
    @Args('input') input: CreateUserInput,
  ): Promise<UserLoginPayload> {
    const { name, surname, email, birthdate, username, surname2, password } =
      input;

    let response: LoginResponse;

    try {
      response = await firstValueFrom(
        this.userService.Register({
          name,
          surname,
          surname2,
          email,
          username,
          birthdate,
          password,
        }),
      );
    } catch (error: unknown) {
      const grpcError = error as GrpcError;

      if (grpcError.code === Number(status.ALREADY_EXISTS)) {
        throw new ConflictException('Usuario ya existe');
      }
      if (grpcError.code === Number(status.INVALID_ARGUMENT)) {
        throw new BadRequestException('Datos de usuario inválidos');
      }
      throw new InternalServerErrorException(
        'Error al conectar con el servicio de usuarios',
      );
    }

    return {
      accessToken: response.accessToken,
      user: this.mapToUserType(response.user),
    };
  }

  @Public()
  @Query(() => UserType, {
    name: 'getUserById',
    description: 'Get a user by their unique ID',
  })
  async getUserById(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<UserType> {
    let user: UserProfile;

    try {
      user = await firstValueFrom(this.userService.getUserById({ id }));
    } catch (error: unknown) {
      const grpcError = error as GrpcError;

      if (grpcError.code === Number(status.NOT_FOUND)) {
        throw new NotFoundException('Usuario no encontrado');
      }

      throw new InternalServerErrorException(
        'Error al conectar con el servicio de usuarios',
      );
    }

    return this.mapToUserType(user);
  }

  @Public()
  @Query(() => UserType, {
    name: 'getUserByUsername',
    description: 'Get a user by their unique username',
  })
  async getUserByUsername(
    @Args('username') username: string,
  ): Promise<UserType> {
    let user: UserProfile;

    try {
      user = await firstValueFrom(
        this.userService.getUserByUsername({ username }),
      );
    } catch (error: unknown) {
      const grpcError = error as GrpcError;

      if (grpcError.code === Number(status.NOT_FOUND)) {
        throw new NotFoundException('Usuario no encontrado');
      }

      throw new InternalServerErrorException(
        'Error al conectar con el servicio de usuarios',
      );
    }

    return this.mapToUserType(user);
  }

  @Mutation(() => UserType, {
    name: 'updateUser',
    description: "Update the authenticated user's own data",
  })
  async updateUser(
    @Args('input') input: UpdateUserInput,
    @GrpcMeta() metadata: Metadata,
  ): Promise<UserType> {
    let user: UserProfile;

    try {
      user = await firstValueFrom(
        this.userService.updateUser(
          {
            name: input.name,
            surname: input.surname,
            surname2: input.surname2,
            username: input.username,
            birthdate: input.birthdate,
          },
          metadata,
        ),
      );
    } catch (error: unknown) {
      const grpcError = error as GrpcError;

      if (grpcError.code === Number(status.NOT_FOUND)) {
        throw new NotFoundException('Usuario no encontrado');
      }
      if (grpcError.code === Number(status.UNAUTHENTICATED)) {
        throw new UnauthorizedException('No autenticado');
      }
      if (grpcError.code === Number(status.INVALID_ARGUMENT)) {
        throw new BadRequestException('Datos de usuario inválidos');
      }

      throw new InternalServerErrorException(
        'Error al conectar con el servicio de usuarios',
      );
    }

    return this.mapToUserType(user);
  }
}
