import type { DomainEvent } from '../../../shared/ddd';

export class CommunityNameChangedEvent implements DomainEvent {
  readonly occurredOn: Date;
  readonly type = CommunityNameChangedEvent.name;

  constructor(
    readonly aggregateId: string,
    readonly newName: string,
  ) {
    this.occurredOn = new Date();
  }
}
