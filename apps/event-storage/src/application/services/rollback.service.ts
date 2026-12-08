import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { EventSourcingService, StoredEvent } from './event-sourcing.service';
import type { MessageBusPort } from '../../domain/ports/message-bus.port';

export interface ReconstructedCommunityState {
  name?: string;
  members: Array<{ id: string; name: string }>;
}

@Injectable()
export class RollbackService {
  private readonly logger = new Logger(RollbackService.name);

  constructor(
    private readonly eventSourcingService: EventSourcingService,
    @Inject('MESSAGE_BUS') private readonly messageBus: MessageBusPort,
  ) {}

  async rollback(aggregateId: string, targetRevision: number) {
    this.logger.log(
      `Rollback requested for community ${aggregateId} to revision ${targetRevision}`,
    );

    const events = await this.eventSourcingService.readCommunityStreamUpTo(
      aggregateId,
      targetRevision,
    );

    if (!events.length) {
      throw new NotFoundException(
        `No events for community ${aggregateId} up to revision ${targetRevision}`,
      );
    }

    const state = this.buildState(events);

    // Publicar el rollback al community-service via Kafka
    await this.messageBus.publish('community.rollback', {
      aggregateId,
      targetRevision,
      state,
      timestamp: new Date().toISOString(),
    });

    this.logger.log(
      `Rollback event emitted for community ${aggregateId} (revision ${targetRevision})`,
    );

    return {
      ok: true,
      aggregateId,
      targetRevision,
      eventsApplied: events.length,
      state,
    };
  }

  /**
   * Reconstruye el estado parcial del agregado Community aplicando los eventos
   * en orden. Solo cubre los campos que aparecen en los eventos
   * (name, members). El resto (description, ubi, admins, causes)
   * se mantiene en Mongo.
   */
  private buildState(events: StoredEvent[]): ReconstructedCommunityState {
    const state: ReconstructedCommunityState = {
      members: [],
    };

    for (const event of events) {
      switch (event.type) {
        case 'CommunityNameChangedEvent': {
          const data = event.data as { newName?: string };
          if (data.newName) state.name = data.newName;
          break;
        }
        case 'MemberJoinedCommunityEvent': {
          const data = event.data as { memberId?: string; memberName?: string };
          if (data.memberId && data.memberName) {
            // Evitar duplicados (idempotencia)
            if (!state.members.some((m) => m.id === data.memberId)) {
              state.members.push({ id: data.memberId, name: data.memberName });
            }
          }
          break;
        }
        case 'MemberLeftCommunityEvent': {
          const data = event.data as { memberId?: string };
          if (data.memberId) {
            state.members = state.members.filter((m) => m.id !== data.memberId);
          }
          break;
        }
      }
    }

    return state;
  }
}
