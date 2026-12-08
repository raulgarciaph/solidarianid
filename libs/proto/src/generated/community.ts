import { Metadata } from '@grpc/grpc-js';
import { Observable } from 'rxjs';

// ─── Shared ────────────────────────────────────────────────────────────────

export interface SuccessResponse {
  success: boolean;
  message: string;
}

export interface UserItem {
  id: string;
  name: string;
  isAdmin?: boolean;
}

// ─── Communities ───────────────────────────────────────────────────────────

export interface GetAllCommunitiesRequest {
  requestedBy: string;
  page?: number;
  limit?: number;
}

export interface CommunityItem {
  id: string;
  name: string;
  description: string;
  ubi: string;
  bannerUrl: string;
  creationYear: string;
  active: boolean;
  memberCount: number;
}

export interface GetAllCommunitiesResponse {
  communities: CommunityItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface GetCommunityByIdRequest {
  id: string;
}

export interface GetCommunityByIdResponse {
  id: string;
  name: string;
  description: string;
  ubi: string;
  bannerUrl: string;
  creationYear: string;
  active: boolean;
  memberCount: number;
}

export interface CommunityResponse {
  id: string;
  name: string;
  description: string;
  ubi: string;
  bannerUrl: string;
  creationYear: string;
  active: boolean;
}

export type GetCommunityStatsRequest = Record<string, never>;

export interface GetCommunityStatsResponse {
  statsJson: string;
}

export interface CreateCommunityRequest {
  name: string;
  description: string;
  ubi: string;
  bannerUrl: string;
  admins: UserItem[];
  requestedBy: string;
}

export interface UpdateCommunityRequest {
  id: string;
  name?: string;
  description?: string;
  ubi?: string;
  bannerUrl?: string;
  requestedBy: string;
}

export interface DeleteCommunityRequest {
  id: string;
  requestedBy: string;
}

export interface IsCommunityAdminRequest {
  communityId: string;
  userId: string;
}

export interface IsCommunityAdminResponse {
  isAdmin: boolean;
}

export interface ListCommunityMembersRequest {
  communityId: string;
}

export interface ListCommunityMembersResponse {
  members: UserItem[];
}

export interface AddCommunityMemberRequest {
  communityId: string;
  user: UserItem;
  requestedBy: string;
}

export interface RemoveCommunityMemberRequest {
  communityId: string;
  memberId: string;
  requestedBy: string;
}

export interface AddCommunityAdminRequest {
  communityId: string;
  user: UserItem;
  requestedBy: string;
}

export interface RemoveCommunityAdminRequest {
  communityId: string;
  adminId: string;
  requestedBy: string;
}

export interface CauseResponse {
  id: string;
  name: string;
  description: string;
  ubi: string;
  objectives: string[];
  ods: string[];
  status: string;
  deadline: string;
}

export interface ListCausesRequest {
  communityId: string;
}

export interface ListCausesResponse {
  causes: CauseResponse[];
}

export interface GetCauseByIdRequest {
  communityId: string;
  causeId: string;
}

export interface AddCauseRequest {
  communityId: string;
  name: string;
  description: string;
  ubi: string;
  objectives: string[];
  ods: string[];
  deadline: string;
  requestedBy: string;
}

export interface RemoveCauseRequest {
  communityId: string;
  causeId: string;
  requestedBy: string;
}

export interface ListCauseContributorsRequest {
  communityId: string;
  causeId: string;
}

export interface ListCauseContributorsResponse {
  contributors: UserItem[];
}

export interface ActionResponse {
  id: string;
  name: string;
  description: string;
  ubi: string;
  type: string;
  startDate: string;
  endDate: string;
}

export interface ListActionsRequest {
  communityId: string;
  causeId: string;
}

export interface ListActionsResponse {
  actions: ActionResponse[];
}

export interface GetActionByIdRequest {
  communityId: string;
  causeId: string;
  actionId: string;
}

export interface AddActionRequest {
  communityId: string;
  causeId: string;
  name: string;
  description: string;
  ubi: string;
  type: string;
  startDate: string;
  endDate: string;
  requestedBy: string;
}

export interface RemoveActionRequest {
  communityId: string;
  causeId: string;
  actionId: string;
  requestedBy: string;
}

export interface ListActionParticipantsRequest {
  communityId: string;
  causeId: string;
  actionId: string;
}

export interface ListActionParticipantsResponse {
  participants: UserItem[];
}

export interface AddActionParticipantRequest {
  communityId: string;
  causeId: string;
  actionId: string;
  user: UserItem;
  requestedBy: string;
}

export interface RemoveActionParticipantRequest {
  communityId: string;
  causeId: string;
  actionId: string;
  userId: string;
  requestedBy: string;
}

export interface GetUserHistoryRequest {
  userId: string;
}

export interface GetUserHistoryResponse {
  historyJson: string;
}

export interface RemoveUserFromCommunityRequest {
  communityId: string;
  userId: string;
  requestedBy: string;
}

export interface RemoveUserFromCommunityResponse {
  success: boolean;
  message: string;
}

export interface CommentItem {
  id: string;
  content: string;
  userId: string;
  username: string;
  timestamp: string;
}

export interface GetCommunityCommentsRequest {
  communityId: string;
  limit?: number;
  offset?: number;
}

export interface GetCommunityCommentsResponse {
  comments: CommentItem[];
}

export interface GetUserCommentsRequest {
  userId: string;
  limit?: number;
  offset?: number;
}

export interface GetUserCommentsResponse {
  comments: CommentItem[];
}

export interface SubscribeCommunityCommentsRequest {
  communityId: string;
}

export interface SubscribeUserCommentsRequest {
  userId: string;
}

export interface CommunityServiceClient {
  // Communities
  getAllCommunities(
    data: GetAllCommunitiesRequest,
    metadata?: Metadata,
  ): Observable<GetAllCommunitiesResponse>;
  getCommunityById(
    data: GetCommunityByIdRequest,
    metadata?: Metadata,
  ): Observable<GetCommunityByIdResponse>;
  getCommunityStats(
    data: GetCommunityStatsRequest,
    metadata?: Metadata,
  ): Observable<GetCommunityStatsResponse>;
  createCommunity(
    data: CreateCommunityRequest,
    metadata?: Metadata,
  ): Observable<CommunityResponse>;
  updateCommunity(
    data: UpdateCommunityRequest,
    metadata?: Metadata,
  ): Observable<CommunityResponse>;
  deleteCommunity(
    data: DeleteCommunityRequest,
    metadata?: Metadata,
  ): Observable<SuccessResponse>;
  isCommunityAdmin(
    data: IsCommunityAdminRequest,
    metadata?: Metadata,
  ): Observable<IsCommunityAdminResponse>;

  // Members & Admins
  listCommunityMembers(
    data: ListCommunityMembersRequest,
    metadata?: Metadata,
  ): Observable<ListCommunityMembersResponse>;
  addCommunityMember(
    data: AddCommunityMemberRequest,
    metadata?: Metadata,
  ): Observable<SuccessResponse>;
  removeCommunityMember(
    data: RemoveCommunityMemberRequest,
    metadata?: Metadata,
  ): Observable<SuccessResponse>;
  addCommunityAdmin(
    data: AddCommunityAdminRequest,
    metadata?: Metadata,
  ): Observable<SuccessResponse>;
  removeCommunityAdmin(
    data: RemoveCommunityAdminRequest,
    metadata?: Metadata,
  ): Observable<SuccessResponse>;

  // Causes
  listCauses(
    data: ListCausesRequest,
    metadata?: Metadata,
  ): Observable<ListCausesResponse>;
  getCauseById(
    data: GetCauseByIdRequest,
    metadata?: Metadata,
  ): Observable<CauseResponse>;
  addCause(
    data: AddCauseRequest,
    metadata?: Metadata,
  ): Observable<CauseResponse>;
  removeCause(
    data: RemoveCauseRequest,
    metadata?: Metadata,
  ): Observable<SuccessResponse>;
  listCauseContributors(
    data: ListCauseContributorsRequest,
    metadata?: Metadata,
  ): Observable<ListCauseContributorsResponse>;

  // Actions
  listActions(
    data: ListActionsRequest,
    metadata?: Metadata,
  ): Observable<ListActionsResponse>;
  getActionById(
    data: GetActionByIdRequest,
    metadata?: Metadata,
  ): Observable<ActionResponse>;
  addAction(
    data: AddActionRequest,
    metadata?: Metadata,
  ): Observable<ActionResponse>;
  removeAction(
    data: RemoveActionRequest,
    metadata?: Metadata,
  ): Observable<SuccessResponse>;
  listActionParticipants(
    data: ListActionParticipantsRequest,
    metadata?: Metadata,
  ): Observable<ListActionParticipantsResponse>;
  addActionParticipant(
    data: AddActionParticipantRequest,
    metadata?: Metadata,
  ): Observable<SuccessResponse>;
  removeActionParticipant(
    data: RemoveActionParticipantRequest,
    metadata?: Metadata,
  ): Observable<SuccessResponse>;

  // History
  getUserHistory(
    data: GetUserHistoryRequest,
    metadata?: Metadata,
  ): Observable<GetUserHistoryResponse>;
  removeUserFromCommunity(
    data: RemoveUserFromCommunityRequest,
    metadata?: Metadata,
  ): Observable<RemoveUserFromCommunityResponse>;
  getCommunityComments(
    data: GetCommunityCommentsRequest,
    metadata?: Metadata,
  ): Observable<GetCommunityCommentsResponse>;
  getUserComments(
    data: GetUserCommentsRequest,
    metadata?: Metadata,
  ): Observable<GetUserCommentsResponse>;
  subscribeCommunityComments(
    data: SubscribeCommunityCommentsRequest,
    metadata?: Metadata,
  ): Observable<CommentItem>;
  subscribeUserComments(
    data: SubscribeUserCommentsRequest,
    metadata?: Metadata,
  ): Observable<CommentItem>;
}
