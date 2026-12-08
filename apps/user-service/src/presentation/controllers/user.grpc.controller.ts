import { Controller, Logger } from '@nestjs/common';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { Metadata, status } from '@grpc/grpc-js';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import { UserService } from '../../application/services/user.service';
import { PasswordService } from '../../application/services/password.service';
import { KafkaService } from '../../application/services/kafka.service';
import { ConflictError } from '@app/shared';

interface LoginRequest {
  email: string;
  password: string;
}

@Controller()
export class UserGrpcController {
  private readonly logger = new Logger(UserGrpcController.name);

  constructor(
    private readonly userService: UserService,
    private readonly passwordService: PasswordService,
    private readonly jwtService: JwtService,
    private readonly kafkaService: KafkaService,
  ) {}

  @GrpcMethod('UserService', 'Login')
  async login(data: LoginRequest) {
    const passwordResult = await this.passwordService.validatePassword(
      data.email,
      data.password,
    );

    if (passwordResult.isLeft()) {
      throw new RpcException({
        code: status.UNAUTHENTICATED,
        message: 'Credenciales inválidas',
      });
    }

    const user = await this.userService.findByEmail(data.email);
    if (!user) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: 'Usuario no encontrado',
      });
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id.value,
      email: user.email,
      roles: ['USER'],
    });

    return {
      accessToken,
      user: {
        id: user.id.value,
        email: user.email,
        username: user.username,
        name: user.name,
        surname: user.surname,
        surname2: user.surname2,
        birthdate: user.birthdate?.toISOString(),
        userIconUrl: user.userIconUrl,
      },
    };
  }

  @GrpcMethod('UserService', 'Me')
  async me(_: unknown, metadata: Metadata) {
    const sub = metadata.get('x-user-id')[0]?.toString();

    this.logger.log(`Me called — x-user-id: ${sub}`);

    if (!sub) {
      throw new RpcException({
        code: status.UNAUTHENTICATED,
        message: 'missing identity',
      });
    }

    const user = await this.userService.findById(sub);
    if (!user) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: 'Usuario no encontrado',
      });
    }

    return {
      id: user.id.value,
      email: user.email,
      username: user.username,
      name: user.name,
      surname: user.surname,
      surname2: user.surname2,
      birthdate: user.birthdate?.toISOString(),
      userIconUrl: user.userIconUrl,
    };
  }

  @GrpcMethod('UserService', 'LoginWithGoogle')
  async loginWithGoogle(data: {
    email: string;
    googleId: string;
    name: string;
    surname: string;
    picture: string;
    birthdate?: string;
  }) {
    let user = await this.userService.findByEmail(data.email);

    if (!user) {
      const username = `g_${data.googleId}`.slice(0, 40);
      const birthdate = data.birthdate ? new Date(data.birthdate) : new Date(0);
      const result = await this.userService.create(
        data.name,
        data.surname,
        data.email,
        birthdate,
        username,
      );

      await this.userService.update(
        result.isLeft() ? '' : result.value.id.value,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        data.picture,
      );

      if (result.isLeft()) {
        throw new RpcException({
          code: status.INTERNAL,
          message: result.value.errorMessage ?? 'Error al crear el usuario',
        });
      }

      user = result.value;
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id.value,
      email: user.email,
      roles: ['USER'],
    });

    return {
      accessToken,
      user: {
        id: user.id.value,
        email: user.email,
        username: user.username,
        name: user.name,
        surname: user.surname,
        surname2: user.surname2,
        birthdate: user.birthdate?.toISOString(),
        userIconUrl: user.userIconUrl,
      },
    };
  }

  @GrpcMethod('UserService', 'Register')
  async register(data: {
    name: string;
    surname: string;
    surname2?: string;
    email: string;
    username: string;
    birthdate: string;
    password: string;
  }) {
    const userResponse = await this.userService.create(
      data.name,
      data.surname,
      data.email,
      new Date(data.birthdate),
      data.username,
      data.surname2,
    );

    if (userResponse.isLeft()) {
      const isConflict = userResponse.value instanceof ConflictError;
      throw new RpcException({
        code: isConflict ? status.ALREADY_EXISTS : status.INVALID_ARGUMENT,
        message: userResponse.value.errorMessage,
      });
    }

    const user = userResponse.value;

    const passResponse = await this.passwordService.createPassword(
      data.email,
      data.password,
    );

    if (passResponse.isLeft()) {
      await this.userService.remove(user.id.value);
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message:
          passResponse.value.errorMessage ?? 'Error al crear la contraseña',
      });
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id.value,
      email: user.email,
      roles: ['USER'],
    });

    return {
      accessToken,
      user: {
        id: user.id.value,
        name: user.name,
        surname: user.surname,
        surname2: user.surname2,
        email: user.email,
        username: user.username,
        birthdate: user.birthdate.toISOString(),
        userIconUrl: user.userIconUrl,
      },
    };
  }

  @GrpcMethod('UserService', 'GetUserById')
  async getUserById(data: { id: string }) {
    const user = await this.userService.findById(data.id);

    if (!user) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: 'Usuario no encontrado',
      });
    }

    return {
      id: user.id.value,
      email: user.email,
      username: user.username,
      name: user.name,
      surname: user.surname,
      surname2: user.surname2,
      birthdate: user.birthdate?.toISOString(),
      userIconUrl: user.userIconUrl,
    };
  }

  @GrpcMethod('UserService', 'GetUserByUsername')
  async getUserByUsername(data: { username: string }) {
    const user = await this.userService.findByUsername(data.username);

    if (!user) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: 'Usuario no encontrado',
      });
    }

    return {
      id: user.id.value,
      email: user.email,
      username: user.username,
      name: user.name,
      surname: user.surname,
      surname2: user.surname2,
      birthdate: user.birthdate?.toISOString(),
      userIconUrl: user.userIconUrl,
    };
  }

  @GrpcMethod('UserService', 'UpdateUser')
  async updateUser(
    data: {
      name?: string;
      surname?: string;
      surname2?: string;
      username?: string;
      birthdate?: string;
    },
    metadata: Metadata,
  ) {
    const sub = metadata.get('x-user-id')[0]?.toString();

    if (!sub) {
      throw new RpcException({
        code: status.UNAUTHENTICATED,
        message: 'missing identity',
      });
    }

    const result = await this.userService.update(
      sub,
      data.name,
      data.surname,
      data.birthdate ? new Date(data.birthdate) : undefined,
      data.username,
      data.surname2,
    );

    if (result.isLeft()) {
      const err = result.value;
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: err.errorMessage ?? 'Error al actualizar el usuario',
      });
    }

    const user = result.value;
    return {
      id: user.id.value,
      email: user.email,
      username: user.username,
      name: user.name,
      surname: user.surname,
      surname2: user.surname2,
      birthdate: user.birthdate?.toISOString(),
      userIconUrl: user.userIconUrl,
    };
  }

  @GrpcMethod('UserService', 'SendComment')
  async sendComment(
    data: { communityId: string; content: string },
    metadata: Metadata,
  ) {
    const sub = metadata.get('x-user-id')[0]?.toString();

    if (!sub) {
      throw new RpcException({
        code: status.UNAUTHENTICATED,
        message: 'missing identity',
      });
    }

    const user = await this.userService.findById(sub);
    if (!user) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: 'Usuario no encontrado',
      });
    }

    if (!data.content?.trim()) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: 'El contenido del comentario no puede estar vacío',
      });
    }

    const timestamp = new Date().toISOString();

    await this.kafkaService.requestSendComment(
      data.communityId,
      sub,
      data.content,
    );

    return {
      id: randomUUID(),
      content: data.content,
      userId: sub,
      username: user.username,
      timestamp,
    };
  }

  // ─── Kafka request handlers ───────────────────────────────────────────────

  @GrpcMethod('UserService', 'RequestCreateCommunity')
  async requestCreateCommunity(data: {
    userId: string;
    userName: string;
    userEmail: string;
    communityData: {
      name: string;
      description: string;
      ubi: string;
      bannerUrl?: string;
    };
  }) {
    this.logger.log(
      `gRPC RequestCreateCommunity called by user ${data.userId}`,
    );
    await this.kafkaService.requestCreateCommunity(
      {
        userId: data.userId,
        userName: data.userName,
        userEmail: data.userEmail,
      },
      {
        name: data.communityData.name,
        description: data.communityData.description,
        ubi: data.communityData.ubi,
        bannerUrl: data.communityData.bannerUrl,
      },
    );
    return {
      success: true,
      message: 'Solicitud de creación de comunidad enviada',
    };
  }

  @GrpcMethod('UserService', 'RequestJoinCommunity')
  async requestJoinCommunity(data: {
    communityId: string;
    userId: string;
    name: string;
  }) {
    this.logger.log(
      `gRPC RequestJoinCommunity: user ${data.userId} → community ${data.communityId}`,
    );
    await this.kafkaService.requestJoinCommunity(
      data.communityId,
      data.name,
      data.userId,
    );
    return { success: true, message: 'Solicitud de unión a comunidad enviada' };
  }

  @GrpcMethod('UserService', 'RequestAddAdmin')
  async requestAddAdmin(data: {
    communityId: string;
    userId: string;
    requestedBy: string;
  }) {
    this.logger.log(
      `gRPC RequestAddAdmin: user ${data.userId} in community ${data.communityId}`,
    );
    await this.kafkaService.requestAddAdminRole(
      data.communityId,
      data.userId,
      data.requestedBy,
    );
    return {
      success: true,
      message: 'Solicitud de asignación de admin enviada',
    };
  }

  @GrpcMethod('UserService', 'RequestRemoveAdmin')
  async requestRemoveAdmin(data: {
    communityId: string;
    userId: string;
    requestedBy: string;
  }) {
    this.logger.log(
      `gRPC RequestRemoveAdmin: user ${data.userId} in community ${data.communityId}`,
    );
    await this.kafkaService.requestRemoveAdminRole(
      data.communityId,
      data.userId,
      data.requestedBy,
    );
    return {
      success: true,
      message: 'Solicitud de eliminación de admin enviada',
    };
  }

  @GrpcMethod('UserService', 'RequestCreateCause')
  async requestCreateCause(data: {
    communityId: string;
    requesterId: string;
    name: string;
    description: string;
    ubi: string;
    deadline: string;
    objectives: string[];
    ods: string[];
  }) {
    this.logger.log(
      `gRPC RequestCreateCause: community ${data.communityId} by user ${data.requesterId}`,
    );

    const user = await this.userService.findById(data.requesterId);
    if (!user) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: 'Usuario solicitante no encontrado',
      });
    }

    await this.kafkaService.requestCreateCause({
      communityId: data.communityId,
      requesterId: data.requesterId,
      requesterName: user.name,
      requesterEmail: user.email,
      name: data.name,
      description: data.description,
      ubi: data.ubi,
      deadline: new Date(data.deadline),
      objectives: data.objectives,
      ods: data.ods,
    });
    return { success: true, message: 'Solicitud de creación de causa enviada' };
  }

  @GrpcMethod('UserService', 'RequestCreateAction')
  async requestCreateAction(data: {
    communityId: string;
    causeId: string;
    requesterId: string;
    actionData: {
      name: string;
      description: string;
      ubi: string;
      type: string;
      startDate: string;
      endDate: string;
    };
  }) {
    this.logger.log(
      `gRPC RequestCreateAction: cause ${data.causeId} by user ${data.requesterId}`,
    );

    const user = await this.userService.findById(data.requesterId);
    if (!user) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: 'Usuario solicitante no encontrado',
      });
    }

    await this.kafkaService.requestCreateAction({
      communityId: data.communityId,
      causeId: data.causeId,
      requesterId: data.requesterId,
      requesterName: user.name,
      requesterEmail: user.email,
      actionData: {
        name: data.actionData.name,
        description: data.actionData.description,
        ubi: data.actionData.ubi,
        type: data.actionData.type as never,
        startDate: new Date(data.actionData.startDate),
        endDate: new Date(data.actionData.endDate),
      },
    });
    return {
      success: true,
      message: 'Solicitud de creación de acción enviada',
    };
  }

  @GrpcMethod('UserService', 'RequestJoinAction')
  async requestJoinAction(data: {
    communityId: string;
    causeId: string;
    actionId: string;
    userId: string;
  }) {
    this.logger.log(
      `gRPC RequestJoinAction: action ${data.actionId} by user ${data.userId}`,
    );
    await this.kafkaService.requestJoinAction(
      data.communityId,
      data.causeId,
      data.actionId,
      data.userId,
    );
    return { success: true, message: 'Solicitud de unión a acción enviada' };
  }
}
