import { Controller, Logger } from '@nestjs/common';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { Observable } from 'rxjs';
import { CommunityFeatureService } from '../application/services/community-feature.service';
import { MembersService } from '../application/services/members.service';
import { CommentsService } from '../application/services/comments.service';
import {
  CommentsStreamService,
  CommentStreamItem,
} from '../application/services/comments-stream.service';
import { CausesService } from '../application/services/causes.service';
import type {
  GetAllCommunitiesRequest,
  GetCommunityStatsRequest,
  CreateCommunityRequest,
  UpdateCommunityRequest,
  DeleteCommunityRequest,
  IsCommunityAdminRequest,
  ListCommunityMembersRequest,
  AddCommunityMemberRequest,
  RemoveCommunityMemberRequest,
  AddCommunityAdminRequest,
  RemoveCommunityAdminRequest,
  ListCausesRequest,
  GetCauseByIdRequest,
  AddCauseRequest,
  RemoveCauseRequest,
  ListCauseContributorsRequest,
  ListActionsRequest,
  GetActionByIdRequest,
  AddActionRequest,
  RemoveActionRequest,
  ListActionParticipantsRequest,
  AddActionParticipantRequest,
  RemoveActionParticipantRequest,
  GetUserHistoryRequest,
  RemoveUserFromCommunityRequest,
} from '@app/proto';
import type { Community } from '../domain/entities/community.model';
import type { Cause } from '../domain/entities/cause.model';
import type { Action } from '../domain/entities/action.model';
import { NotFoundError } from '../domain/errors/domain-errors';

@Controller()
export class CommunityGrpcController {
  private readonly logger = new Logger(CommunityGrpcController.name);

  constructor(
    private readonly communityFeatureService: CommunityFeatureService,
    private readonly membersService: MembersService,
    private readonly commentsService: CommentsService,
    private readonly commentsStreamService: CommentsStreamService,
    private readonly causesService: CausesService,
  ) {}

  // ─── Helpers ─────────────────────────────────────────────────────────────

  private mapCommunity(c: Community) {
    return {
      id: c.id.value,
      name: c.name,
      description: c.description,
      ubi: c.ubi,
      bannerUrl: c.bannerUrl ?? '',
      creationYear: c.creationYear ? c.creationYear.toISOString() : '',
      active: c.active ?? true,
    };
  }

  private mapCause(cause: Cause) {
    return {
      id: cause.id.value,
      name: cause.name,
      description: cause.description,
      ubi: cause.ubi ?? '',
      objectives: cause.objectives ?? [],
      ods: cause.ods ? cause.ods.map(String) : [],
      status: cause.status ?? '',
      deadline: cause.deadline ? cause.deadline.toISOString() : '',
    };
  }

  private mapAction(action: Action) {
    return {
      id: action.id.value,
      name: action.name,
      description: action.description,
      ubi: action.ubi ?? '',
      type: action.type ?? '',
      startDate: action.startDate ? action.startDate.toISOString() : '',
      endDate: action.endDate ? action.endDate.toISOString() : '',
    };
  }

  private throwNotFound(msg: string): never {
    throw new RpcException({ code: status.NOT_FOUND, message: msg });
  }

  private throwInvalid(msg: string): never {
    throw new RpcException({ code: status.INVALID_ARGUMENT, message: msg });
  }

  private throwPermission(msg: string): never {
    throw new RpcException({ code: status.PERMISSION_DENIED, message: msg });
  }

  // ─── Communities ─────────────────────────────────────────────────────────

  @GrpcMethod('CommunityService', 'GetAllCommunities')
  async getAllCommunities(data: GetAllCommunitiesRequest) {
    this.logger.log('gRPC GetAllCommunities called');
    const page = data.page && data.page > 0 ? data.page : 1;
    const limit = data.limit && data.limit > 0 ? data.limit : 20;
    const result = await this.communityFeatureService.findAll({ page, limit });
    return {
      communities: result.data.map((c) => ({
        ...this.mapCommunity(c),
        memberCount: c.members?.length ?? 0,
      })),
      page: result.page,
      limit: result.limit ?? limit,
      total: result.total,
      totalPages: result.totalPages ?? 0,
    };
  }

  @GrpcMethod('CommunityService', 'GetCommunityById')
  async getCommunityById(data: { id: string }) {
    this.logger.log(`gRPC GetCommunityById called for id ${data.id}`);
    const community = await this.communityFeatureService.findOne(data.id);
    if (community.isLeft()) {
      if (community.value instanceof NotFoundError) {
        this.throwNotFound(community.value.errorMessage);
      }
      this.throwInvalid(community.value.errorMessage);
    }
    return {
      ...this.mapCommunity(community.value),
      memberCount: community.value.members?.length ?? 0,
    };
  }

  @GrpcMethod('CommunityService', 'GetCommunityStats')
  async getCommunityStats() {
    this.logger.log('gRPC GetCommunityStats called');
    const stats = await this.communityFeatureService.getStats();
    return { statsJson: JSON.stringify(stats) };
  }

  @GrpcMethod('CommunityService', 'CreateCommunity')
  async createCommunity(data: CreateCommunityRequest) {
    this.logger.log('gRPC CreateCommunity called');
    if (!data.name || !data.description || !data.ubi) {
      this.throwInvalid('name, description and ubi are required');
    }
    const community = await this.communityFeatureService.create({
      name: data.name,
      description: data.description,
      ubi: data.ubi,
      bannerUrl: data.bannerUrl ?? '',
      admins: (data.admins ?? []).map((a) => ({ id: a.id, name: a.name })),
    });

    if (community.isLeft()) {
      this.throwInvalid(community.value.errorMessage);
    }

    return this.mapCommunity(community.value);
  }

  @GrpcMethod('CommunityService', 'UpdateCommunity')
  async updateCommunity(data: UpdateCommunityRequest) {
    this.logger.log(`gRPC UpdateCommunity called for id ${data.id}`);
    const updateDto: Record<string, unknown> = {};
    if (data.name) updateDto.name = data.name;
    if (data.description) updateDto.description = data.description;
    if (data.ubi) updateDto.ubi = data.ubi;
    if (data.bannerUrl) updateDto.bannerUrl = data.bannerUrl;
    const community = await this.communityFeatureService.update(
      data.id,
      updateDto,
    );
    if (community.isLeft()) {
      if (community.value instanceof NotFoundError) {
        this.throwNotFound(community.value.errorMessage);
      }
      this.throwInvalid(community.value.errorMessage);
    }

    return this.mapCommunity(community.value);
  }

  @GrpcMethod('CommunityService', 'DeleteCommunity')
  async deleteCommunity(data: DeleteCommunityRequest) {
    this.logger.log(`gRPC DeleteCommunity called for id ${data.id}`);
    const isAdmin = await this.communityFeatureService.checkIsAdmin(
      data.id,
      data.requestedBy,
    );
    if (!isAdmin)
      this.throwPermission(`User ${data.requestedBy} is not an admin`);
    await this.communityFeatureService.delete(data.id);
    return { success: true, message: `Community ${data.id} deleted` };
  }

  @GrpcMethod('CommunityService', 'IsCommunityAdmin')
  async isCommunityAdmin(data: IsCommunityAdminRequest) {
    this.logger.log(
      `gRPC IsCommunityAdmin called: community ${data.communityId}, user ${data.userId}`,
    );
    const isAdmin = await this.communityFeatureService.checkIsAdmin(
      data.communityId,
      data.userId,
    );
    return { isAdmin };
  }

  // ─── Members & Admins ────────────────────────────────────────────────────

  @GrpcMethod('CommunityService', 'ListCommunityMembers')
  async listCommunityMembers(data: ListCommunityMembersRequest) {
    this.logger.log(
      `gRPC ListCommunityMembers called for community ${data.communityId}`,
    );
    const community = await this.communityFeatureService.findOne(
      data.communityId,
    );

    if (community.isLeft()) {
      if (community.value instanceof NotFoundError) {
        this.throwNotFound(community.value.errorMessage);
      }
      this.throwInvalid(community.value.errorMessage);
    }

    const adminIds = new Set((community.value.admins ?? []).map((a) => a.id));
    const allMembers = [
      ...(community.value.members ?? []).map((m) => ({
        id: m.id,
        name: m.name,
        isAdmin: adminIds.has(m.id),
      })),
      ...(community.value.admins ?? [])
        .filter(
          (a) => !(community.value.members ?? []).some((m) => m.id === a.id),
        )
        .map((a) => ({ id: a.id, name: a.name, isAdmin: true })),
    ];
    return { members: allMembers };
  }

  @GrpcMethod('CommunityService', 'AddCommunityMember')
  async addCommunityMember(data: AddCommunityMemberRequest) {
    this.logger.log(
      `gRPC AddCommunityMember called for community ${data.communityId}`,
    );
    await this.membersService.addMember(data.communityId, {
      id: data.user.id,
      name: data.user.name,
    });
    return { success: true, message: `Member ${data.user.id} added` };
  }

  @GrpcMethod('CommunityService', 'RemoveCommunityMember')
  async removeCommunityMember(data: RemoveCommunityMemberRequest) {
    this.logger.log(
      `gRPC RemoveCommunityMember called for community ${data.communityId}`,
    );
    const isSelfRemoval = data.requestedBy === data.memberId;
    if (!isSelfRemoval) {
      const isAdmin = await this.communityFeatureService.checkIsAdmin(
        data.communityId,
        data.requestedBy,
      );
      if (!isAdmin)
        this.throwPermission(`User ${data.requestedBy} is not an admin`);
    }
    await this.membersService.removeMember(data.communityId, data.memberId);
    return { success: true, message: `Member ${data.memberId} removed` };
  }

  @GrpcMethod('CommunityService', 'AddCommunityAdmin')
  async addCommunityAdmin(data: AddCommunityAdminRequest) {
    this.logger.log(
      `gRPC AddCommunityAdmin called for community ${data.communityId}`,
    );
    const isAdmin = await this.communityFeatureService.checkIsAdmin(
      data.communityId,
      data.requestedBy,
    );
    if (!isAdmin)
      this.throwPermission(`User ${data.requestedBy} is not an admin`);
    await this.membersService.addAdmin(data.communityId, {
      id: data.user.id,
      name: data.user.name,
    });
    return { success: true, message: `Admin ${data.user.id} added` };
  }

  @GrpcMethod('CommunityService', 'RemoveCommunityAdmin')
  async removeCommunityAdmin(data: RemoveCommunityAdminRequest) {
    this.logger.log(
      `gRPC RemoveCommunityAdmin called for community ${data.communityId}`,
    );
    const isAdmin = await this.communityFeatureService.checkIsAdmin(
      data.communityId,
      data.requestedBy,
    );
    if (!isAdmin)
      this.throwPermission(`User ${data.requestedBy} is not an admin`);
    await this.membersService.removeAdmin(data.communityId, data.adminId);
    return { success: true, message: `Admin ${data.adminId} removed` };
  }

  // ─── Causes ──────────────────────────────────────────────────────────────

  @GrpcMethod('CommunityService', 'ListCauses')
  async listCauses(data: ListCausesRequest) {
    this.logger.log(`gRPC ListCauses called for community ${data.communityId}`);
    const causes = await this.causesService.getCauses(data.communityId);
    if (causes.isLeft()) {
      if (causes.value instanceof NotFoundError) {
        this.throwNotFound(causes.value.errorMessage);
      }
      this.throwInvalid(causes.value.errorMessage);
    }
    return { causes: causes.value.map((c) => this.mapCause(c)) };
  }

  @GrpcMethod('CommunityService', 'GetCauseById')
  async getCauseById(data: GetCauseByIdRequest) {
    this.logger.log(
      `gRPC GetCauseById called: community ${data.communityId}, cause ${data.causeId}`,
    );
    const cause = await this.causesService.getCause(
      data.communityId,
      data.causeId,
    );
    if (cause.isLeft()) {
      if (cause.value instanceof NotFoundError) {
        this.throwNotFound(cause.value.errorMessage);
      }
      this.throwInvalid(cause.value.errorMessage);
    }
    return this.mapCause(cause.value);
  }

  @GrpcMethod('CommunityService', 'AddCause')
  async addCause(data: AddCauseRequest) {
    this.logger.log(`gRPC AddCause called for community ${data.communityId}`);
    if (!data.name || !data.description || !data.deadline) {
      this.throwInvalid('name, description and deadline are required');
    }
    const community = await this.causesService.addCause(data.communityId, {
      name: data.name,
      description: data.description,
      ubi: data.ubi ?? '',
      objectives: data.objectives ?? [],
      ods: data.ods as never[],
      deadline: new Date(data.deadline),
    });

    if (community.isLeft()) {
      if (community.value instanceof NotFoundError) {
        this.throwNotFound(community.value.errorMessage);
      }
      this.throwInvalid(community.value.errorMessage);
    }

    const added = community.value.causes.at(-1);
    if (!added) this.throwNotFound('Cause not found after creation');
    return this.mapCause(added);
  }

  @GrpcMethod('CommunityService', 'RemoveCause')
  async removeCause(data: RemoveCauseRequest) {
    this.logger.log(
      `gRPC RemoveCause called: community ${data.communityId}, cause ${data.causeId}`,
    );
    const isAdmin = await this.communityFeatureService.checkIsAdmin(
      data.communityId,
      data.requestedBy,
    );
    if (!isAdmin)
      this.throwPermission(`User ${data.requestedBy} is not an admin`);
    await this.causesService.removeCause(data.communityId, data.causeId);
    return { success: true, message: `Cause ${data.causeId} removed` };
  }

  @GrpcMethod('CommunityService', 'ListCauseContributors')
  async listCauseContributors(data: ListCauseContributorsRequest) {
    this.logger.log(
      `gRPC ListCauseContributors called: community ${data.communityId}, cause ${data.causeId}`,
    );
    const contributors = await this.causesService.getContributors(
      data.communityId,
      data.causeId,
    );

    if (contributors.isLeft()) {
      if (contributors.value instanceof NotFoundError) {
        this.throwNotFound(contributors.value.errorMessage);
      }
      this.throwInvalid(contributors.value.errorMessage);
    }

    return {
      contributors: contributors.value.map((u) => ({ id: u.id, name: u.name })),
    };
  }

  // ─── Actions ─────────────────────────────────────────────────────────────

  @GrpcMethod('CommunityService', 'ListActions')
  async listActions(data: ListActionsRequest) {
    this.logger.log(
      `gRPC ListActions called: community ${data.communityId}, cause ${data.causeId}`,
    );
    const actions = await this.causesService.getActions(
      data.communityId,
      data.causeId,
    );

    if (actions.isLeft()) {
      if (actions.value instanceof NotFoundError) {
        this.throwNotFound(actions.value.errorMessage);
      }
      this.throwInvalid(actions.value.errorMessage);
    }

    return { actions: actions.value.map((a) => this.mapAction(a)) };
  }

  @GrpcMethod('CommunityService', 'GetActionById')
  async getActionById(data: GetActionByIdRequest) {
    this.logger.log(
      `gRPC GetActionById: community ${data.communityId}, cause ${data.causeId}, action ${data.actionId}`,
    );
    const action = await this.causesService.getAction(
      data.communityId,
      data.causeId,
      data.actionId,
    );
    if (action.isLeft()) {
      if (action.value instanceof NotFoundError) {
        this.throwNotFound(action.value.errorMessage);
      }
      this.throwInvalid(action.value.errorMessage);
    }
    return this.mapAction(action.value);
  }

  @GrpcMethod('CommunityService', 'AddAction')
  async addAction(data: AddActionRequest) {
    this.logger.log(
      `gRPC AddAction called: community ${data.communityId}, cause ${data.causeId}`,
    );
    if (!data.name || !data.description || !data.startDate || !data.endDate) {
      this.throwInvalid(
        'name, description, startDate and endDate are required',
      );
    }
    const community = await this.causesService.addAction(
      data.communityId,
      data.causeId,
      {
        name: data.name,
        description: data.description,
        ubi: data.ubi ?? '',
        type: data.type as never,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
      },
    );

    if (community.isLeft()) {
      if (community.value instanceof NotFoundError) {
        this.throwNotFound(community.value.errorMessage);
      }
      this.throwInvalid(community.value.errorMessage);
    }

    const cause = community.value.causes.find(
      (c) => c.id.value === data.causeId,
    );
    const added = cause?.actions[cause.actions.length - 1];
    if (!added) this.throwNotFound('Action not found after creation');
    return this.mapAction(added);
  }

  @GrpcMethod('CommunityService', 'RemoveAction')
  async removeAction(data: RemoveActionRequest) {
    this.logger.log(
      `gRPC RemoveAction: community ${data.communityId}, cause ${data.causeId}, action ${data.actionId}`,
    );
    const isAdmin = await this.communityFeatureService.checkIsAdmin(
      data.communityId,
      data.requestedBy,
    );
    if (!isAdmin)
      this.throwPermission(`User ${data.requestedBy} is not an admin`);
    await this.causesService.removeAction(
      data.communityId,
      data.causeId,
      data.actionId,
    );
    return { success: true, message: `Action ${data.actionId} removed` };
  }

  @GrpcMethod('CommunityService', 'ListActionParticipants')
  async listActionParticipants(data: ListActionParticipantsRequest) {
    this.logger.log(
      `gRPC ListActionParticipants: community ${data.communityId}, cause ${data.causeId}, action ${data.actionId}`,
    );
    const participants = await this.causesService.getParticipants(
      data.communityId,
      data.causeId,
      data.actionId,
    );

    if (participants.isLeft()) {
      if (participants.value instanceof NotFoundError) {
        this.throwNotFound(participants.value.errorMessage);
      }
      this.throwInvalid(participants.value.errorMessage);
    }

    return {
      participants: participants.value.map((u) => ({ id: u.id, name: u.name })),
    };
  }

  @GrpcMethod('CommunityService', 'AddActionParticipant')
  async addActionParticipant(data: AddActionParticipantRequest) {
    this.logger.log(
      `gRPC AddActionParticipant: community ${data.communityId}, cause ${data.causeId}, action ${data.actionId}`,
    );
    await this.causesService.addParticipant(
      data.communityId,
      data.causeId,
      data.actionId,
      { id: data.user.id, name: data.user.name },
    );
    return { success: true, message: `Participant ${data.user.id} added` };
  }

  @GrpcMethod('CommunityService', 'RemoveActionParticipant')
  async removeActionParticipant(data: RemoveActionParticipantRequest) {
    this.logger.log(
      `gRPC RemoveActionParticipant: community ${data.communityId}, cause ${data.causeId}, action ${data.actionId}`,
    );
    await this.causesService.removeParticipant(
      data.communityId,
      data.causeId,
      data.actionId,
      data.userId,
    );
    return { success: true, message: `Participant ${data.userId} removed` };
  }

  // ─── History ─────────────────────────────────────────────────────────────

  @GrpcMethod('CommunityService', 'GetUserHistory')
  async getUserHistory(data: GetUserHistoryRequest) {
    this.logger.log(`gRPC GetUserHistory called for user ${data.userId}`);
    const history = await this.communityFeatureService.getUserHistory(
      data.userId,
    );
    return { historyJson: JSON.stringify(history) };
  }

  @GrpcMethod('CommunityService', 'RemoveUserFromCommunity')
  async removeUserFromCommunity(data: RemoveUserFromCommunityRequest) {
    this.logger.log(
      `gRPC RemoveUserFromCommunity: user ${data.userId} from community ${data.communityId}`,
    );

    const isAdmin = await this.communityFeatureService.checkIsAdmin(
      data.communityId,
      data.requestedBy,
    );
    if (!isAdmin) {
      return {
        success: false,
        message: `User ${data.requestedBy} is not an admin of community ${data.communityId}`,
      };
    }

    const result = await this.membersService.removeMember(
      data.communityId,
      data.userId,
    );
    if (result.isLeft()) {
      return { success: false, message: result.value.errorMessage };
    }

    return {
      success: true,
      message: `User ${data.userId} removed from community ${data.communityId}`,
    };
  }

  @GrpcMethod('CommunityService', 'GetCommunityComments')
  async getCommunityComments(data: {
    communityId: string;
    limit?: number;
    offset?: number;
  }) {
    this.logger.log(
      `gRPC GetCommunityComments for community ${data.communityId}`,
    );
    const comments = await this.commentsService.getCommunityComments(
      data.communityId,
      data.limit ?? 50,
      data.offset ?? 0,
    );
    return {
      comments: comments.map((c) => ({
        id: c.id.value,
        content: c.content,
        userId: c.userID,
        username: c.username,
        timestamp: c.timestamp,
      })),
    };
  }

  @GrpcMethod('CommunityService', 'GetUserComments')
  async getUserComments(data: {
    userId: string;
    limit?: number;
    offset?: number;
  }) {
    this.logger.log(`gRPC GetUserComments for user ${data.userId}`);
    const comments = await this.commentsService.getUserComments(
      data.userId,
      data.limit ?? 50,
      data.offset ?? 0,
    );
    return {
      comments: comments.map((c) => ({
        id: c.id.value,
        content: c.content,
        userId: c.userID,
        username: c.username,
        timestamp: c.timestamp,
      })),
    };
  }

  @GrpcMethod('CommunityService', 'SubscribeCommunityComments')
  subscribeCommunityComments(data: {
    communityId: string;
  }): Observable<CommentStreamItem> {
    this.logger.log(
      `gRPC SubscribeCommunityComments for community ${data.communityId}`,
    );
    return this.commentsStreamService.getCommunityStream(data.communityId);
  }

  @GrpcMethod('CommunityService', 'SubscribeUserComments')
  subscribeUserComments(data: {
    userId: string;
  }): Observable<CommentStreamItem> {
    this.logger.log(`gRPC SubscribeUserComments for user ${data.userId}`);
    return this.commentsStreamService.getUserStream(data.userId);
  }
}
