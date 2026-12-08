import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  OnModuleInit,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import { Metadata, status } from '@grpc/grpc-js';
import { USER_SERVICE_NAME } from '@app/proto';
import type { UserServiceClient } from '@app/proto';
import { CurrentUser, JwtAuthGuard, Public } from '@app/auth';
import type { ICurrentUser } from '@app/auth';
import { UserProfileResponseDto } from '../dto/user-profile.dto';
import { RegisterUserDto } from '../dto/register-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { RequestAcceptedResponseDto } from '../dto/request-accepted.dto';
import {
  RequestCreateCommunityDto,
  RequestCreateCauseDto,
  RequestCreateActionDto,
} from '../dto/community-requests.dto';

interface GrpcError extends Error {
  code: status;
}

function handleGrpcError(error: unknown): never {
  const err = error as GrpcError;
  if (err.code === status.NOT_FOUND) throw new NotFoundException(err.message);
  throw new InternalServerErrorException(
    err.message ?? 'Error en el servicio de usuarios',
  );
}

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UserController implements OnModuleInit {
  private svc!: UserServiceClient;

  constructor(@Inject('USER_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.svc = this.client.getService<UserServiceClient>(USER_SERVICE_NAME);
  }

  // ─── Profile ──────────────────────────────────────────────────────────────

  @Get(':id')
  @ApiOperation({ summary: 'Obtener perfil de usuario por id' })
  @ApiOkResponse({ type: UserProfileResponseDto })
  async getUserById(@Param('id') id: string): Promise<UserProfileResponseDto> {
    try {
      return await firstValueFrom(this.svc.getUserById({ id }));
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Post()
  @Public()
  @ApiOperation({ summary: 'Registrar nuevo usuario' })
  @ApiCreatedResponse({ type: UserProfileResponseDto })
  async register(@Body() dto: RegisterUserDto) {
    try {
      const res = await firstValueFrom(
        this.svc.Register({
          name: dto.name,
          surname: dto.surname,
          surname2: dto.surname2,
          email: dto.email,
          username: dto.username,
          birthdate: dto.birthdate,
          password: dto.password,
        }),
      );
      return res.user;
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar perfil de usuario' })
  @ApiOkResponse({ type: UserProfileResponseDto })
  async updateUser(
    @CurrentUser() user: ICurrentUser,
    @Body() dto: UpdateUserDto,
  ): Promise<UserProfileResponseDto> {
    const metadata = new Metadata();
    metadata.set('x-user-id', user.sub);
    try {
      return await firstValueFrom(
        this.svc.updateUser(
          {
            name: dto.name,
            surname: dto.surname,
            surname2: dto.surname2,
            username: dto.username,
            birthdate: dto.birthdate,
          },
          metadata,
        ),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  // ─── Community requests ───────────────────────────────────────────────────

  @Post('communities/request')
  @ApiOperation({ summary: 'Solicitar creación de comunidad' })
  @ApiCreatedResponse({ type: RequestAcceptedResponseDto })
  async requestCreateCommunity(
    @CurrentUser() user: ICurrentUser,
    @Body() dto: RequestCreateCommunityDto,
  ): Promise<RequestAcceptedResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.requestCreateCommunity({
          userId: user.sub,
          userName: user.sub,
          userEmail: user.email,
          communityData: {
            name: dto.communityData.name,
            description: dto.communityData.description,
            ubi: dto.communityData.ubi,
            bannerUrl: dto.communityData.bannerUrl,
          },
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Post('communities/:communityId/join')
  @ApiOperation({ summary: 'Solicitar unirse a una comunidad' })
  @ApiCreatedResponse({ type: RequestAcceptedResponseDto })
  async requestJoinCommunity(
    @CurrentUser() user: ICurrentUser,
    @Param('communityId') communityId: string,
  ): Promise<RequestAcceptedResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.requestJoinCommunity({
          communityId,
          userId: user.sub,
          name: user.sub,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Post('communities/:communityId/admins/:userId')
  @ApiOperation({ summary: 'Solicitar añadir admin a una comunidad' })
  @ApiCreatedResponse({ type: RequestAcceptedResponseDto })
  async requestAddAdmin(
    @CurrentUser() user: ICurrentUser,
    @Param('communityId') communityId: string,
    @Param('userId') userId: string,
  ): Promise<RequestAcceptedResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.requestAddAdmin({
          communityId,
          userId,
          requestedBy: user.sub,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Delete('communities/:communityId/admins/:userId')
  @ApiOperation({ summary: 'Solicitar quitar admin de una comunidad' })
  @ApiOkResponse({ type: RequestAcceptedResponseDto })
  async requestRemoveAdmin(
    @CurrentUser() user: ICurrentUser,
    @Param('communityId') communityId: string,
    @Param('userId') userId: string,
  ): Promise<RequestAcceptedResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.requestRemoveAdmin({
          communityId,
          userId,
          requestedBy: user.sub,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  // ─── Cause & action requests ──────────────────────────────────────────────

  @Post('causes/request')
  @ApiOperation({ summary: 'Solicitar creación de causa' })
  @ApiCreatedResponse({ type: RequestAcceptedResponseDto })
  async requestCreateCause(
    @CurrentUser() user: ICurrentUser,
    @Body() dto: RequestCreateCauseDto,
  ): Promise<RequestAcceptedResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.requestCreateCause({
          communityId: dto.communityId,
          requesterId: user.sub,
          name: dto.name,
          description: dto.description,
          ubi: dto.ubi ?? '',
          deadline: dto.deadline,
          objectives: dto.objectives,
          ods: dto.ods,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Post('actions/request')
  @ApiOperation({ summary: 'Solicitar creación de acción' })
  @ApiCreatedResponse({ type: RequestAcceptedResponseDto })
  async requestCreateAction(
    @CurrentUser() user: ICurrentUser,
    @Body() dto: RequestCreateActionDto,
  ): Promise<RequestAcceptedResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.requestCreateAction({
          communityId: dto.communityId,
          causeId: dto.causeId,
          requesterId: user.sub,
          actionData: {
            name: dto.actionData.name,
            description: dto.actionData.description,
            ubi: dto.actionData.ubi ?? '',
            type: dto.actionData.type,
            startDate: dto.actionData.startDate,
            endDate: dto.actionData.endDate,
          },
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Post('communities/:communityId/causes/:causeId/actions/:actionId/join')
  @ApiOperation({ summary: 'Solicitar unirse a una acción' })
  @ApiCreatedResponse({ type: RequestAcceptedResponseDto })
  async requestJoinAction(
    @CurrentUser() user: ICurrentUser,
    @Param('communityId') communityId: string,
    @Param('causeId') causeId: string,
    @Param('actionId') actionId: string,
  ): Promise<RequestAcceptedResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.requestJoinAction({
          communityId,
          causeId,
          actionId,
          userId: user.sub,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }
}
