import type { DomainEvent } from '../../../shared/ddd';

export class MemberLeftCommunityEvent implements DomainEvent {
  readonly occurredOn: Date;
  readonly type = MemberLeftCommunityEvent.name;

  constructor(
    readonly aggregateId: string,
    readonly memberId: string,
  ) {
    this.occurredOn = new Date();
  }
}
