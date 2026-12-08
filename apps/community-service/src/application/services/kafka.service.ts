import { Inject, Injectable, Logger } from '@nestjs/common';
import { CommunityFeatureService } from './community-feature.service';
import { MembersService } from './members.service';
import { CausesService } from './causes.service';
import { CommentsService } from './comments.service';
import type { MessageBusPort } from '../../domain/ports/message-bus.port';
import { CommunityApprovedEvent } from '../../domain/events/consumer/community-approved.event';
import { CauseRequestEvent } from '../../domain/events/consumer/cause.request.event';
import { CauseApprovedEvent } from '../../domain/events/consumer/cause-approved.event';
import { ActionRequestEvent } from '../../domain/events/consumer/action-request.event';
import { CreateActionDto } from '../../presentation/dto/create-community.dto';
import { ActionType, CauseStatus, ODS } from '../../domain/entities/enums';

@Injectable()
export class KafkaService {
  private readonly logger = new Logger(KafkaService.name);

  constructor(
    private readonly communityFeatureService: CommunityFeatureService,
    private readonly membersService: MembersService,
    private readonly causesService: CausesService,
    private readonly commentsService: CommentsService,
    @Inject('MESSAGE_BUS') private readonly messageBus: MessageBusPort,
  ) {}

  // ==========================================
  // EVENT HANDLERS
  // ==========================================

  async handleJoinCommunityRequest(data: {
    communityId: string;
    name: string;
    userId: string;
    timestamp: string;
  }): Promise<void> {
    this.logger.log(
      `Processing community.join.request: User ${data.userId} requesting to join community ${data.communityId}`,
    );

    const result = await this.membersService.addMember(data.communityId, {
      id: data.userId,
      name: data.name,
    });

    if (result.isLeft()) {
      this.logger.error(
        `Error adding user ${data.userId} to community ${data.communityId}: ${result.value.errorMessage}`,
      );
      return;
    }

    this.logger.log(
      `User ${data.userId} added to community ${data.communityId} successfully`,
    );
  }

  async handleCommunityApproved(data: CommunityApprovedEvent): Promise<void> {
    this.logger.log(`Processing request.community.approved: ${data.data.name}`);

    const communityData = {
      name: data.data.name,
      description: data.data.description,
      ubi: data.data.ubi,
      bannerUrl: data.data.bannerUrl || '',
      admins: [{ id: data.userId, name: data.userName }],
      causes: (data.data.causes ?? []).map((c) => ({
        name: c.name,
        description: c.description,
        ubi: c.ubi,
        objectives: c.objectives ?? [],
        ods: (c.ods ?? []) as ODS[],
        status: c.status as CauseStatus | undefined,
        deadline: new Date(c.deadline),
        actions: (c.actions ?? []).map((a) => ({
          name: a.name,
          description: a.description,
          ubi: a.ubi,
          type: (a.type ?? 'OTHER') as ActionType,
          startDate: new Date(a.startDate),
          endDate: new Date(a.endDate),
        })),
      })),
    };

    const result = await this.communityFeatureService.create(communityData);

    if (result.isLeft()) {
      this.logger.error('Error creating community:', result.value.errorMessage);
      await this.emitCommunityCreatedConfirmation({
        requestId: data.requestId,
        communityId: null,
        status: 'error',
        message: result.value.errorMessage,
      });
      return;
    }

    const community = result.value;
    await this.emitCommunityCreatedConfirmation({
      requestId: data.requestId,
      communityId: community.id.value,
      status: 'success',
      message: `Community "${data.data.name}" created successfully`,
    });
    this.logger.log(`Community created: ${community.id.value}`);
  }

  async handleCommunityDelete(data: {
    communityId: string;
    requestedBy: string;
  }): Promise<void> {
    this.logger.log(`Processing community.delete: ${data.communityId}`);

    const result = await this.communityFeatureService.delete(data.communityId);

    if (result.isLeft()) {
      this.logger.error(
        `Error deleting community ${data.communityId}:`,
        result.value.errorMessage,
      );
      await this.emitCommunityDeletedConfirmation({
        communityId: data.communityId,
        requestedBy: data.requestedBy,
        status: 'error',
        message: result.value.errorMessage,
      });
      return;
    }

    await this.emitCommunityDeletedConfirmation({
      communityId: data.communityId,
      requestedBy: data.requestedBy,
      status: 'success',
      message: `Community ${data.communityId} deleted successfully`,
    });
    this.logger.log(`Community ${data.communityId} deleted successfully`);
  }

  async handleRemoveAdminRole(data: {
    communityId: string;
    userId: string;
    requestedBy: string;
    timestamp: string;
  }): Promise<void> {
    this.logger.log(
      `Processing community.admin.remove: User ${data.userId} from community ${data.communityId}`,
    );

    const isRequesterAdmin = await this.communityFeatureService.checkIsAdmin(
      data.communityId,
      data.requestedBy,
    );
    if (!isRequesterAdmin) {
      this.logger.error(
        `User ${data.requestedBy} is not an admin of community ${data.communityId}`,
      );
      await this.emitAdminRemovedConfirmation({
        communityId: data.communityId,
        userId: data.userId,
        requestedBy: data.requestedBy,
        status: 'error',
        message: `User ${data.requestedBy} is not an admin of community ${data.communityId}`,
      });
      return;
    }

    const isTargetAdmin = await this.communityFeatureService.checkIsAdmin(
      data.communityId,
      data.userId,
    );
    if (!isTargetAdmin) {
      this.logger.error(
        `User ${data.userId} is not an admin of community ${data.communityId}`,
      );
      await this.emitAdminRemovedConfirmation({
        communityId: data.communityId,
        userId: data.userId,
        requestedBy: data.requestedBy,
        status: 'error',
        message: `User ${data.userId} is not an admin of community ${data.communityId}`,
      });
      return;
    }

    const result = await this.membersService.removeAdmin(
      data.communityId,
      data.userId,
    );

    if (result.isLeft()) {
      this.logger.error(
        `Error removing admin ${data.userId}:`,
        result.value.errorMessage,
      );
      await this.emitAdminRemovedConfirmation({
        communityId: data.communityId,
        userId: data.userId,
        requestedBy: data.requestedBy,
        status: 'error',
        message: result.value.errorMessage,
      });
      return;
    }

    await this.emitAdminRemovedConfirmation({
      communityId: data.communityId,
      userId: data.userId,
      requestedBy: data.requestedBy,
      status: 'success',
      message: `Admin ${data.userId} removed from community ${data.communityId}`,
    });
    this.logger.log(
      `Admin ${data.userId} removed from community ${data.communityId}`,
    );
  }

  async handleRemoveCauseFromCommunity(data: {
    communityId: string;
    causeId: string;
    requestedBy: string;
    timestamp: string;
  }): Promise<void> {
    this.logger.log(
      `Processing community.cause.remove: Cause ${data.causeId} from community ${data.communityId}`,
    );

    const result = await this.causesService.removeCause(
      data.communityId,
      data.causeId,
    );

    if (result.isLeft()) {
      this.logger.error(
        `Error removing cause ${data.causeId}:`,
        result.value.errorMessage,
      );
      return;
    }

    this.logger.log(
      `Cause ${data.causeId} removed from community ${data.communityId}`,
    );
  }

  async handleRemoveActionFromCommunity(data: {
    communityId: string;
    actionId: string;
    requestedBy: string;
    timestamp: string;
  }): Promise<void> {
    this.logger.log(
      `Processing community.action.remove: Action ${data.actionId} from community ${data.communityId}`,
    );

    const result = await this.causesService.removeActionGlobal(
      data.communityId,
      data.actionId,
    );

    if (result.isLeft()) {
      this.logger.error('Error removing action:', result.value.errorMessage);
      return;
    }

    this.logger.log(`Action ${data.actionId} removed successfully`);
  }

  async handleAddAdminRole(data: {
    communityId: string;
    userId: string;
    userName: string;
    requestedBy: string;
    timestamp: string;
  }): Promise<void> {
    this.logger.log(
      `Processing community.admin.add: User ${data.userId} to community ${data.communityId}`,
    );

    const isRequesterAdmin = await this.communityFeatureService.checkIsAdmin(
      data.communityId,
      data.requestedBy,
    );
    if (!isRequesterAdmin) {
      this.logger.error(
        `User ${data.requestedBy} is not an admin of community ${data.communityId}`,
      );
      return;
    }

    const result = await this.membersService.addAdmin(data.communityId, {
      id: data.userId,
      name: data.userName,
    });

    if (result.isLeft()) {
      this.logger.error(
        `Error adding admin ${data.userId}:`,
        result.value.errorMessage,
      );
      return;
    }

    this.logger.log(
      `User ${data.userId} added as admin to community ${data.communityId}`,
    );
  }

  async handleJoinAction(data: {
    communityId: string;
    causeId: string;
    actionId: string;
    userId: string;
    userName: string;
    timestamp: string;
  }): Promise<void> {
    this.logger.log(
      `Processing community.action.join: User ${data.userId} to action ${data.actionId}`,
    );

    const result = await this.causesService.addParticipant(
      data.communityId,
      data.causeId,
      data.actionId,
      { id: data.userId, name: data.userName },
    );

    if (result.isLeft()) {
      this.logger.error(
        `Error adding user ${data.userId} to action ${data.actionId}:`,
        result.value.errorMessage,
      );
      return;
    }

    this.logger.log(
      `User ${data.userId} added to action ${data.actionId} successfully`,
    );
  }

  async handleCauseRequest(data: CauseRequestEvent): Promise<void> {
    this.logger.log(
      `Processing cause-request: "${data.name}" for community ${data.communityId}`,
    );

    const isAdmin = await this.communityFeatureService.checkIsAdmin(
      data.communityId,
      data.requesterId,
    );

    if (!isAdmin) {
      this.logger.warn(
        `Acceso denegado: El usuario ${data.requesterId} no es administrador de ${data.communityId}`,
      );
      return;
    }

    await this.emitCauseValidatedEvent(data);
  }

  async handleCauseApproved(data: CauseApprovedEvent): Promise<void> {
    this.logger.log(`Processing request.cause.approved: ${data.name}`);

    const causeData = {
      name: data.name,
      description: data.description,
      ubi: data.ubi,
      objectives: data.objectives,
      ods: data.ods,
      deadline: new Date(data.deadline),
    };

    const result = await this.causesService.addCause(
      data.communityId,
      causeData,
    );

    if (result.isLeft()) {
      this.logger.error('Error creating cause:', result.value.errorMessage);
      await this.emitCauseCreatedConfirmation({
        requestId: data.requesterId,
        communityId: null,
        status: 'error',
        message: result.value.errorMessage,
      });
      return;
    }

    await this.emitCauseCreatedConfirmation({
      requestId: data.requesterId,
      communityId: data.communityId.toString(),
      status: 'success',
      message: `Cause "${data.name}" created successfully`,
    });
    this.logger.log(`Cause created: ${data.name}`);
  }

  async handleActionRequest(data: ActionRequestEvent): Promise<void> {
    this.logger.log(
      `Processing action-request: "${data.actionData.name}" for community ${data.communityId}`,
    );

    const isAdmin = await this.communityFeatureService.checkIsAdmin(
      data.communityId,
      data.requesterId,
    );

    if (!isAdmin) {
      this.logger.warn(
        `Acceso denegado: El usuario ${data.requesterId} no es administrador de ${data.communityId}`,
      );
      return;
    }

    await this.emitActionValidatedEvent(data);
  }

  async handleActionApproved(data: {
    communityId: string;
    causeId: string;
    requesterId: string;
    name: string;
    description: string;
    ubi: string;
    type: string;
    startDate: Date;
    endDate: Date;
  }): Promise<void> {
    this.logger.log(
      `Processing action.approved event for community ${data.communityId}`,
    );

    const actionDto: CreateActionDto = {
      name: data.name,
      description: data.description,
      ubi: data.ubi,
      type: data.type as ActionType,
      startDate: data.startDate,
      endDate: data.endDate,
    };

    const result = await this.causesService.addAction(
      data.communityId,
      data.causeId,
      actionDto,
    );

    if (result.isLeft()) {
      this.logger.error(
        `Error creating action from Kafka event: ${result.value.errorMessage}`,
      );
      return;
    }

    this.logger.log(`Action "${data.name}" created successfully in community.`);
  }

  async handleSendComment(data: {
    communityId: string;
    userId: string;
    username: string;
    content: string;
  }): Promise<void> {
    this.logger.log(
      `Processing community.comment.sent: User ${data.userId} → community ${data.communityId}`,
    );
    const comment = await this.commentsService.sendComment(
      data.communityId,
      data.userId,
      data.username,
      data.content,
    );
    if (comment.isLeft()) {
      this.logger.error(
        `Error sending comment: ${comment.value.errorMessage} (User: ${data.userId}, Community: ${data.communityId})`,
      );
    } else {
      this.logger.log(
        `Comment sent successfully by user ${comment.value.username} to community ${data.communityId}`,
      );
    }
  }

  async handleCommunityRollback(data: {
    aggregateId: string;
    targetRevision: number;
    state: {
      name?: string;
      members: Array<{ id: string; name: string }>;
    };
    timestamp: string;
  }): Promise<void> {
    this.logger.log(
      `Processing community.rollback for ${data.aggregateId} to revision ${data.targetRevision}`,
    );

    const result = await this.communityFeatureService.applyRollback(
      data.aggregateId,
      data.state,
    );

    if (result.isLeft()) {
      this.logger.error(
        `Error applying rollback for ${data.aggregateId}: ${result.value.errorMessage}`,
      );
      return;
    }

    this.logger.log(`Rollback applied successfully for ${data.aggregateId}`);
  }

  // ==========================================
  // EVENT EMITTERS
  // ==========================================

  private async emitCommunityCreatedConfirmation(data: {
    requestId: string;
    communityId: string | null;
    status: 'success' | 'error';
    message: string;
  }): Promise<void> {
    await this.messageBus.publish('community.created.confirmation', {
      ...data,
      timestamp: new Date().toISOString(),
    });
    this.logger.log('Event community.created.confirmation emitted');
  }

  private async emitCommunityDeletedConfirmation(data: {
    communityId: string;
    requestedBy: string;
    status: 'success' | 'error';
    message: string;
  }): Promise<void> {
    await this.messageBus.publish('community.deleted.confirmation', {
      ...data,
      timestamp: new Date().toISOString(),
    });
    this.logger.log('Event community.deleted.confirmation emitted');
  }

  private async emitAdminRemovedConfirmation(data: {
    communityId: string;
    userId: string;
    requestedBy: string;
    status: 'success' | 'error';
    message: string;
  }): Promise<void> {
    await this.messageBus.publish('community.admin.removed.confirmation', {
      ...data,
      timestamp: new Date().toISOString(),
    });
    this.logger.log('Event community.admin.removed.confirmation emitted');
  }

  private async emitCauseValidatedEvent(
    data: CauseRequestEvent,
  ): Promise<void> {
    await this.messageBus.publish('cause.request.validated', {
      ...data,
      validationTimestamp: new Date().toISOString(),
      validatedBy: 'CommunityService',
    });
    this.logger.log(`Event 'cause.request.validated' emitted successfully`);
  }

  private async emitCauseCreatedConfirmation(data: {
    requestId: string;
    communityId: string | null;
    status: 'success' | 'error';
    message: string;
  }): Promise<void> {
    await this.messageBus.publish('cause.created.confirmation', {
      ...data,
      timestamp: new Date().toISOString(),
    });
    this.logger.log('Event cause.created.confirmation emitted');
  }

  private async emitActionValidatedEvent(
    data: ActionRequestEvent,
  ): Promise<void> {
    await this.messageBus.publish('action.request.validated', {
      ...data,
      validationTimestamp: new Date().toISOString(),
      validatedBy: 'CommunityService',
    });
    this.logger.log(`Event 'action.request.validated' emitted successfully`);
  }
}
