import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  OnModuleInit,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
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
import { status } from '@grpc/grpc-js';
import { COMMUNITY_SERVICE_NAME } from '@app/proto';
import type { CommunityServiceClient } from '@app/proto';
import { CurrentUser, JwtAuthGuard } from '@app/auth';
import type { ICurrentUser } from '@app/auth';
import { CommunitiesPageDto } from './dto/community-response.dto';
import {
  CreateCommunityDto,
  UpdateCommunityDto,
  CommunityResponseDto,
  SuccessResponseDto,
  IsCommunityAdminResponseDto,
} from './dto/community.dto';
import { MembersListDto, AddMemberBodyDto } from './dto/members.dto';
import {
  CreateCauseDto,
  CauseResponseDto,
  CausesListDto,
  ContributorsListDto,
} from './dto/cause.dto';
import {
  CreateActionDto,
  ActionResponseDto,
  ActionsListDto,
  AddParticipantDto,
  ParticipantsListDto,
} from './dto/action.dto';

interface GrpcError extends Error {
  code: status;
}

function handleGrpcError(error: unknown): never {
  const err = error as GrpcError;
  if (err.code === status.NOT_FOUND) throw new NotFoundException(err.message);
  throw new InternalServerErrorException(
    err.message ?? 'Error en el servicio de comunidades',
  );
}

@ApiTags('Communities')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('communities')
export class CommunityController implements OnModuleInit {
  private svc!: CommunityServiceClient;

  constructor(
    @Inject('COMMUNITY_PACKAGE') private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.svc = this.client.getService<CommunityServiceClient>(
      COMMUNITY_SERVICE_NAME,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Listar todas las comunidades' })
  @ApiOkResponse({ type: CommunitiesPageDto })
  async findAll(
    @CurrentUser() user: ICurrentUser,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ): Promise<CommunitiesPageDto> {
    return firstValueFrom(
      this.svc.getAllCommunities({ requestedBy: user.sub, page, limit }),
    );
  }

  @Get('stats')
  @ApiOperation({
    summary: 'Obtener estadísticas del dashboard de comunidades',
  })
  async getStats() {
    try {
      const res = await firstValueFrom(this.svc.getCommunityStats({}));
      const statsJson = res.statsJson;
      return JSON.parse(statsJson) as unknown;
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Get('user/:userId/history')
  @ApiOperation({ summary: 'Obtener historial de comunidades de un usuario' })
  async getUserHistory(@Param('userId') userId: string) {
    try {
      const res = await firstValueFrom(this.svc.getUserHistory({ userId }));
      return JSON.parse(res.historyJson) as unknown;
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener comunidad por id' })
  async findOne(@Param('id') id: string) {
    try {
      return await firstValueFrom(this.svc.getCommunityById({ id }));
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Get(':id/is-admin/:userId')
  @ApiOperation({ summary: 'Comprobar si un usuario es admin de la comunidad' })
  @ApiOkResponse({ type: IsCommunityAdminResponseDto })
  async isAdmin(
    @Param('id') communityId: string,
    @Param('userId') userId: string,
  ): Promise<IsCommunityAdminResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.isCommunityAdmin({ communityId, userId }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Post()
  @ApiOperation({ summary: 'Crear una comunidad' })
  @ApiCreatedResponse({ type: CommunityResponseDto })
  async create(
    @CurrentUser() user: ICurrentUser,
    @Body() dto: CreateCommunityDto,
  ): Promise<CommunityResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.createCommunity({
          name: dto.name,
          description: dto.description,
          ubi: dto.ubi,
          bannerUrl: dto.bannerUrl ?? '',
          admins: dto.admins,
          requestedBy: user.sub,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar una comunidad' })
  @ApiOkResponse({ type: CommunityResponseDto })
  async update(
    @CurrentUser() user: ICurrentUser,
    @Param('id') id: string,
    @Body() dto: UpdateCommunityDto,
  ): Promise<CommunityResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.updateCommunity({ id, ...dto, requestedBy: user.sub }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una comunidad' })
  @ApiOkResponse({ type: SuccessResponseDto })
  async remove(
    @CurrentUser() user: ICurrentUser,
    @Param('id') id: string,
  ): Promise<SuccessResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.deleteCommunity({ id, requestedBy: user.sub }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }
}

@ApiTags('Communities / Members')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('communities')
export class CommunityMembersController implements OnModuleInit {
  private svc!: CommunityServiceClient;

  constructor(
    @Inject('COMMUNITY_PACKAGE') private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.svc = this.client.getService<CommunityServiceClient>(
      COMMUNITY_SERVICE_NAME,
    );
  }

  @Get(':id/members')
  @ApiOperation({ summary: 'Listar miembros de una comunidad' })
  @ApiOkResponse({ type: MembersListDto })
  async listMembers(@Param('id') communityId: string): Promise<MembersListDto> {
    try {
      return await firstValueFrom(
        this.svc.listCommunityMembers({ communityId }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Post(':id/members')
  @ApiOperation({ summary: 'Añadir miembro a una comunidad' })
  @ApiCreatedResponse({ type: SuccessResponseDto })
  async addMember(
    @CurrentUser() user: ICurrentUser,
    @Param('id') communityId: string,
    @Body() dto: AddMemberBodyDto,
  ): Promise<SuccessResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.addCommunityMember({
          communityId,
          user: { id: dto.id, name: dto.name },
          requestedBy: user.sub,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Delete(':id/members/:memberId')
  @ApiOperation({ summary: 'Eliminar miembro de una comunidad' })
  @ApiOkResponse({ type: SuccessResponseDto })
  async removeMember(
    @CurrentUser() user: ICurrentUser,
    @Param('id') communityId: string,
    @Param('memberId') memberId: string,
  ): Promise<SuccessResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.removeCommunityMember({
          communityId,
          memberId,
          requestedBy: user.sub,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Post(':id/admins')
  @ApiOperation({ summary: 'Añadir admin a una comunidad' })
  @ApiCreatedResponse({ type: SuccessResponseDto })
  async addAdmin(
    @CurrentUser() user: ICurrentUser,
    @Param('id') communityId: string,
    @Body() dto: AddMemberBodyDto,
  ): Promise<SuccessResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.addCommunityAdmin({
          communityId,
          user: { id: dto.id, name: dto.name },
          requestedBy: user.sub,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Delete(':id/admins/:adminId')
  @ApiOperation({ summary: 'Eliminar admin de una comunidad' })
  @ApiOkResponse({ type: SuccessResponseDto })
  async removeAdmin(
    @CurrentUser() user: ICurrentUser,
    @Param('id') communityId: string,
    @Param('adminId') adminId: string,
  ): Promise<SuccessResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.removeCommunityAdmin({
          communityId,
          adminId,
          requestedBy: user.sub,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }
}

@ApiTags('Communities / Causes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('communities')
export class CommunityCausesController implements OnModuleInit {
  private svc!: CommunityServiceClient;

  constructor(
    @Inject('COMMUNITY_PACKAGE') private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.svc = this.client.getService<CommunityServiceClient>(
      COMMUNITY_SERVICE_NAME,
    );
  }

  @Get(':id/causes')
  @ApiOperation({ summary: 'Listar causas de una comunidad' })
  @ApiOkResponse({ type: CausesListDto })
  async listCauses(@Param('id') communityId: string): Promise<CausesListDto> {
    try {
      return await firstValueFrom(this.svc.listCauses({ communityId }));
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Get(':id/causes/:causeId')
  @ApiOperation({ summary: 'Obtener una causa por id' })
  @ApiOkResponse({ type: CauseResponseDto })
  async getCause(
    @Param('id') communityId: string,
    @Param('causeId') causeId: string,
  ): Promise<CauseResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.getCauseById({ communityId, causeId }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Get(':id/causes/:causeId/contributors')
  @ApiOperation({ summary: 'Listar contribuidores de una causa' })
  @ApiOkResponse({ type: ContributorsListDto })
  async listContributors(
    @Param('id') communityId: string,
    @Param('causeId') causeId: string,
  ): Promise<ContributorsListDto> {
    try {
      return await firstValueFrom(
        this.svc.listCauseContributors({ communityId, causeId }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Post(':id/causes')
  @ApiOperation({ summary: 'Añadir causa a una comunidad' })
  @ApiCreatedResponse({ type: CauseResponseDto })
  async addCause(
    @CurrentUser() user: ICurrentUser,
    @Param('id') communityId: string,
    @Body() dto: CreateCauseDto,
  ): Promise<CauseResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.addCause({
          communityId,
          name: dto.name,
          description: dto.description,
          ubi: dto.ubi ?? '',
          objectives: dto.objectives,
          ods: dto.ods,
          deadline: dto.deadline,
          requestedBy: user.sub,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Delete(':id/causes/:causeId')
  @ApiOperation({ summary: 'Eliminar una causa' })
  @ApiOkResponse({ type: SuccessResponseDto })
  async removeCause(
    @CurrentUser() user: ICurrentUser,
    @Param('id') communityId: string,
    @Param('causeId') causeId: string,
  ): Promise<SuccessResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.removeCause({ communityId, causeId, requestedBy: user.sub }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }
}

@ApiTags('Communities / Actions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('communities')
export class CommunityActionsController implements OnModuleInit {
  private svc!: CommunityServiceClient;

  constructor(
    @Inject('COMMUNITY_PACKAGE') private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.svc = this.client.getService<CommunityServiceClient>(
      COMMUNITY_SERVICE_NAME,
    );
  }

  @Get(':id/causes/:causeId/actions')
  @ApiOperation({ summary: 'Listar acciones de una causa' })
  @ApiOkResponse({ type: ActionsListDto })
  async listActions(
    @Param('id') communityId: string,
    @Param('causeId') causeId: string,
  ): Promise<ActionsListDto> {
    try {
      return await firstValueFrom(
        this.svc.listActions({ communityId, causeId }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Get(':id/causes/:causeId/actions/:actionId')
  @ApiOperation({ summary: 'Obtener una acción por id' })
  @ApiOkResponse({ type: ActionResponseDto })
  async getAction(
    @Param('id') communityId: string,
    @Param('causeId') causeId: string,
    @Param('actionId') actionId: string,
  ): Promise<ActionResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.getActionById({ communityId, causeId, actionId }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Post(':id/causes/:causeId/actions')
  @ApiOperation({ summary: 'Añadir acción a una causa' })
  @ApiCreatedResponse({ type: ActionResponseDto })
  async addAction(
    @CurrentUser() user: ICurrentUser,
    @Param('id') communityId: string,
    @Param('causeId') causeId: string,
    @Body() dto: CreateActionDto,
  ): Promise<ActionResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.addAction({
          communityId,
          causeId,
          name: dto.name,
          description: dto.description,
          ubi: dto.ubi ?? '',
          type: dto.type,
          startDate: dto.startDate,
          endDate: dto.endDate,
          requestedBy: user.sub,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Delete(':id/causes/:causeId/actions/:actionId')
  @ApiOperation({ summary: 'Eliminar una acción' })
  @ApiOkResponse({ type: SuccessResponseDto })
  async removeAction(
    @CurrentUser() user: ICurrentUser,
    @Param('id') communityId: string,
    @Param('causeId') causeId: string,
    @Param('actionId') actionId: string,
  ): Promise<SuccessResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.removeAction({
          communityId,
          causeId,
          actionId,
          requestedBy: user.sub,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Get(':id/causes/:causeId/actions/:actionId/participants')
  @ApiOperation({ summary: 'Listar participantes de una acción' })
  @ApiOkResponse({ type: ParticipantsListDto })
  async listParticipants(
    @Param('id') communityId: string,
    @Param('causeId') causeId: string,
    @Param('actionId') actionId: string,
  ): Promise<ParticipantsListDto> {
    try {
      return await firstValueFrom(
        this.svc.listActionParticipants({ communityId, causeId, actionId }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Post(':id/causes/:causeId/actions/:actionId/participants')
  @ApiOperation({ summary: 'Añadir participante a una acción' })
  @ApiCreatedResponse({ type: SuccessResponseDto })
  async addParticipant(
    @CurrentUser() user: ICurrentUser,
    @Param('id') communityId: string,
    @Param('causeId') causeId: string,
    @Param('actionId') actionId: string,
    @Body() dto: AddParticipantDto,
  ): Promise<SuccessResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.addActionParticipant({
          communityId,
          causeId,
          actionId,
          user: dto.user,
          requestedBy: user.sub,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }

  @Delete(':id/causes/:causeId/actions/:actionId/participants/:userId')
  @ApiOperation({ summary: 'Eliminar participante de una acción' })
  @ApiOkResponse({ type: SuccessResponseDto })
  async removeParticipant(
    @CurrentUser() user: ICurrentUser,
    @Param('id') communityId: string,
    @Param('causeId') causeId: string,
    @Param('actionId') actionId: string,
    @Param('userId') userId: string,
  ): Promise<SuccessResponseDto> {
    try {
      return await firstValueFrom(
        this.svc.removeActionParticipant({
          communityId,
          causeId,
          actionId,
          userId,
          requestedBy: user.sub,
        }),
      );
    } catch (e) {
      handleGrpcError(e);
    }
  }
}
