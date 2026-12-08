import type { DomainEvent } from '../../../shared/ddd';

export class MemberJoinedCommunityEvent implements DomainEvent {
  readonly occurredOn: Date;
  readonly type = MemberJoinedCommunityEvent.name;

  constructor(
    readonly aggregateId: string,
    readonly memberId: string,
    readonly memberName: string,
  ) {
    this.occurredOn = new Date();
  }
}
