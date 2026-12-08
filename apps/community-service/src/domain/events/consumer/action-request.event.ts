export class ActionRequestEvent {
  communityId: string;
  causeId: string;
  requesterId: string;
  actionData: {
    name: string;
    description: string;
    ubi: string;
    type: string;
    startDate: string;
    endDate: string;
  };
}
