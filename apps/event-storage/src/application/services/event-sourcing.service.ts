import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  KurrentDBClient,
  jsonEvent,
  ResolvedEvent,
} from '@kurrent/kurrentdb-client';
import type { IEventOnPublish } from '../../domain/events/ievent';

export interface IncomingEventEnvelope {
  aggregateType: string;
  aggregateId: string;
  eventType: string;
  occurredOn: string;
  payload: Record<string, unknown>;
}

export interface StoredEvent {
  type: string;
  revision: string;
  data: Record<string, unknown>;
  metadata: Record<string, unknown>;
}

@Injectable()
export class EventSourcingService {
  private readonly logger = new Logger(EventSourcingService.name);

  constructor(
    @Inject('EVENT_STORE') private readonly eventStore: KurrentDBClient,
  ) {}

  private streamName(aggregateType: string, aggregateId: string): string {
    return `${aggregateType.toLowerCase()}-${aggregateId}`;
  }

  async appendEvent(envelope: IncomingEventEnvelope): Promise<IEventOnPublish> {
    try {
      const stream = this.streamName(
        envelope.aggregateType,
        envelope.aggregateId,
      );
      this.logger.log(`Appending ${envelope.eventType} to stream ${stream}`);

      const event = jsonEvent({
        type: envelope.eventType,
        data: {
          ...envelope.payload,
          occurredOn: envelope.occurredOn,
        },
        metadata: {
          aggregateType: envelope.aggregateType,
          aggregateId: envelope.aggregateId,
          storedAt: new Date().toISOString(),
        },
      });

      const result = await this.eventStore.appendToStream(stream, [event]);

      this.logger.log(
        `Event stored. Stream: ${stream}, NextExpectedRevision: ${result.nextExpectedRevision}`,
      );

      return {
        status: result.success || true,
        nextExpectedRevision: Number(result.nextExpectedRevision || 0n),
        position: {
          commit: Number(result.position?.commit || 0n),
          prepare: Number(result.position?.prepare || 0n),
        },
      };
    } catch (error) {
      this.logger.error(
        `Error appending event: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }

  async readCommunityStream(aggregateId: string): Promise<StoredEvent[]> {
    const stream = this.streamName('Community', aggregateId);
    this.logger.log(`Reading stream: ${stream}`);

    try {
      const eventStream = this.eventStore.readStream(stream, {
        direction: 'forwards',
        fromRevision: 'start',
      });

      const events: StoredEvent[] = [];
      for await (const resolved of eventStream as AsyncIterable<ResolvedEvent>) {
        const e = resolved.event;
        if (!e) continue;
        events.push({
          type: e.type,
          revision: e.revision.toString(),
          data: e.data as Record<string, unknown>,
          metadata: (e.metadata ?? {}) as Record<string, unknown>,
        });
      }

      this.logger.log(`Read ${events.length} events from ${stream}`);
      return events;
    } catch (error: unknown) {
      const err = error as { type?: string; name?: string; message?: string };
      if (
        err?.type === 'stream-not-found' ||
        err?.name === 'StreamNotFoundError'
      ) {
        throw new NotFoundException(
          `Community stream ${aggregateId} not found`,
        );
      }
      this.logger.error(
        `Error reading stream: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }

  async readCommunityStreamUpTo(
    aggregateId: string,
    targetRevision: number,
  ): Promise<StoredEvent[]> {
    const all = await this.readCommunityStream(aggregateId);
    return all.slice(0, targetRevision + 1);
  }
}
