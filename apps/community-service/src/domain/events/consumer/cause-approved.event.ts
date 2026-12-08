import { ODS } from '../../entities/enums';

export class CauseApprovedEvent {
  communityId: string;
  requesterId: string;
  name: string;
  description: string;
  ubi: string;
  deadline: string;
  objectives: string[];
  ods: ODS[];
  requesterName: string;
  requesterEmail: string;
}
