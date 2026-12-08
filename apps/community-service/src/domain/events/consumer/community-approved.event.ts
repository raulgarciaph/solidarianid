// consumed event

export interface ActionProposal {
  name: string;
  description: string;
  ubi: string;
  type?: string;
  startDate: string;
  endDate: string;
}

export interface CauseProposal {
  name: string;
  description: string;
  ubi: string;
  objectives?: string[];
  ods?: string[];
  status?: string;
  deadline: string;
  actions?: ActionProposal[];
}

export interface CommunityProposal {
  name: string;
  description: string;
  ubi: string;
  bannerUrl: string;
  causes?: CauseProposal[];
}

export class CommunityApprovedEvent {
  constructor(
    public readonly requestId: string,
    public readonly userId: string,
    public readonly userName: string,
    public readonly data: CommunityProposal,
  ) {}
}
