import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { MessageBusPort } from '../../domain/ports/message-bus.port';
import { UserService } from './user.service';
import { ActionType } from '../../presentation/dtos/create-action-request.dto';

export interface CauseRequestPayload {
  communityId: string;
  name: string;
  description: string;
  ubi: string;
  deadline: Date;
  objectives: string[];
  ods: string[];
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
}

export interface ActionRequestPayload {
  communityId: string;
  causeId: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  actionData: {
    name: string;
    description: string;
    ubi: string;
    type: ActionType;
    startDate: Date;
    endDate: Date;
  };
}

@Injectable()
export class KafkaService {
  private readonly logger = new Logger(KafkaService.name);

  constructor(
    @Inject('MESSAGE_BUS') private readonly messageBus: MessageBusPort,
    private readonly userService: UserService,
  ) {}

  async requestRemoveAdminRole(
    communityId: string,
    userId: string,
    requestedBy: string,
  ): Promise<void> {
    this.logger.log(
      `Emitting community.admin.remove event: User ${userId} from community ${communityId}`,
    );

    await this.messageBus.publish('community.admin.remove', {
      communityId,
      userId,
      requestedBy,
      timestamp: new Date().toISOString(),
    });

    this.logger.log('Event community.admin.remove emitted successfully');
  }

  async requestAddAdminRole(
    communityId: string,
    userId: string,
    requestedBy: string,
  ): Promise<void> {
    this.logger.log(
      `Emitting community.admin.add event: User ${userId} to community ${communityId}`,
    );

    const [requester, targetUser] = await Promise.all([
      this.userService.findById(requestedBy),
      this.userService.findById(userId),
    ]);

    if (!requester) {
      throw new NotFoundException(
        `User requesting action (ID: ${requestedBy}) not found`,
      );
    }

    if (!targetUser) {
      throw new NotFoundException(`Target user (ID: ${userId}) not found`);
    }

    await this.messageBus.publish('community.admin.add', {
      communityId,
      userId,
      userName: `${targetUser.name} ${targetUser.surname}`,
      requestedBy,
      timestamp: new Date().toISOString(),
    });

    this.logger.log('Event community.admin.add emitted successfully');
  }

  /*
  Solicitar la creacion de comunidad, causa y accion
  */
  async requestCreateCommunity(
    userData: {
      userId: string;
      userName: string;
      userEmail: string;
    },
    communityData: {
      name: string;
      description: string;
      ubi: string;
      bannerUrl?: string;
      causes?: string[];
    },
  ): Promise<void> {
    this.logger.log(
      `Emitting community.create.request event: User ${userData.userId} requesting community "${communityData.name}"`,
    );

    await this.messageBus.publish('community.create.request', {
      userData,
      communityData,
      timestamp: new Date().toISOString(),
    });

    this.logger.log('Event community.create.request emitted successfully');
  }

  async requestCreateCause(payload: CauseRequestPayload): Promise<void> {
    const topic = 'cause-request';

    try {
      console.log(`[KafkaService] Publicando evento en topic: ${topic}`);
      await this.messageBus.publish(topic, payload);
    } catch (error) {
      console.log(`[KafkaService] Error al publicar mensaje: ${error.message}`);
      throw new InternalServerErrorException(
        'Error enviando solicitud al sistema de mensajería',
      );
    }
  }

  async requestCreateAction(payload: ActionRequestPayload): Promise<void> {
    const topic = 'action-request';

    try {
      console.log(`[KafkaService] Publicando evento en topic: ${topic}`);
      await this.messageBus.publish(topic, payload);
    } catch (error) {
      console.log(`[KafkaService] Error al publicar mensaje: ${error.message}`);
      throw new InternalServerErrorException(
        'Error enviando solicitud al sistema de mensajería',
      );
    }
  }

  async requestJoinAction(
    communityId: string,
    causeId: string,
    actionId: string,
    userId: string,
  ): Promise<void> {
    this.logger.log(
      `Emitting community.action.join event: User ${userId} joining action ${actionId} in cause ${causeId} of community ${communityId}`,
    );

    const user = await this.userService.findById(userId);

    if (!user) {
      throw new NotFoundException(`User (ID: ${userId}) not found`);
    }

    await this.messageBus.publish('community.action.join', {
      communityId,
      causeId,
      actionId,
      userId,
      userName: `${user.name} ${user.surname}`,
      timestamp: new Date().toISOString(),
    });

    this.logger.log('Event community.action.join emitted successfully');
  }

  async requestJoinCommunity(
    communityId: string,
    name: string,
    userId: string,
  ): Promise<void> {
    this.logger.log(
      `Emitting community.join.request event: User ${userId} requesting to join community ${communityId}`,
    );

    await this.messageBus.publish('community.join.request', {
      communityId,
      name,
      userId,
      timestamp: new Date().toISOString(),
    });
    this.logger.log('Event community.join.request emitted successfully');
  }

  async requestSendComment(
    communityId: string,
    userId: string,
    content: string,
  ): Promise<void> {
    this.logger.log(
      `Emitting community.comment.sent: User ${userId} → community ${communityId}`,
    );

    const user = await this.userService.findById(userId);
    if (!user) {
      throw new Error(`User ${userId} not found`);
    }

    await this.messageBus.publish('community.comment.sent', {
      communityId,
      userId,
      username: `${user.username}`,
      content,
      timestamp: new Date().toISOString(),
    });

    this.logger.log('Event community.comment.sent emitted successfully');
  }
}
