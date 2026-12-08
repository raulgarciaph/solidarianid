import { join } from 'path';

export const ADMIN_PACKAGE_NAME = 'admin';
export const ADMIN_SERVICE_NAME = 'AdminService';
export const ADMIN_PROTO_PATH = join(__dirname, 'admin.proto');

export const USER_PACKAGE_NAME = 'user';
export const USER_SERVICE_NAME = 'UserService';
export const USER_PROTO_PATH = join(__dirname, 'user.proto');

export const COMMUNITY_PACKAGE_NAME = 'community';
export const COMMUNITY_SERVICE_NAME = 'CommunityService';
export const COMMUNITY_PROTO_PATH = join(__dirname, 'community.proto');

export * from './generated/admin';
export type {
  MeRequest,
  UserProfile,
  UserServiceClient,
  GoogleLoginRequest,
  LoginRequest,
  RegisterRequest,
  LoginResponse,
  GetUserByIdRequest,
  GetUserByUsernameRequest,
  UpdateUserRequest,
  SendCommentRequest,
  SendCommentResponse,
  RequestAcceptedResponse,
  CommunityDataRequest,
  RequestCreateCommunityRequest,
  RequestJoinCommunityRequest,
  RequestAdminRoleRequest,
  RequestCreateCauseRequest,
  ActionDataRequest,
  RequestCreateActionRequest,
  RequestJoinActionRequest,
} from './generated/user';
export type {
  // Shared
  SuccessResponse,
  UserItem,
  // Communities
  CommunityServiceClient,
  CommunityItem,
  CommunityResponse,
  GetAllCommunitiesRequest,
  GetAllCommunitiesResponse,
  GetCommunityByIdRequest,
  GetCommunityByIdResponse,
  GetCommunityStatsRequest,
  GetCommunityStatsResponse,
  CreateCommunityRequest,
  UpdateCommunityRequest,
  DeleteCommunityRequest,
  IsCommunityAdminRequest,
  IsCommunityAdminResponse,
  // Members & Admins
  ListCommunityMembersRequest,
  ListCommunityMembersResponse,
  AddCommunityMemberRequest,
  RemoveCommunityMemberRequest,
  AddCommunityAdminRequest,
  RemoveCommunityAdminRequest,
  // Causes
  CauseResponse,
  ListCausesRequest,
  ListCausesResponse,
  GetCauseByIdRequest,
  AddCauseRequest,
  RemoveCauseRequest,
  ListCauseContributorsRequest,
  ListCauseContributorsResponse,
  // Actions
  ActionResponse,
  ListActionsRequest,
  ListActionsResponse,
  GetActionByIdRequest,
  AddActionRequest,
  RemoveActionRequest,
  ListActionParticipantsRequest,
  ListActionParticipantsResponse,
  AddActionParticipantRequest,
  RemoveActionParticipantRequest,
  // History
  GetUserHistoryRequest,
  GetUserHistoryResponse,
  RemoveUserFromCommunityRequest,
  RemoveUserFromCommunityResponse,
  CommentItem,
  GetCommunityCommentsRequest,
  GetCommunityCommentsResponse,
  GetUserCommentsRequest,
  GetUserCommentsResponse,
  SubscribeCommunityCommentsRequest,
  SubscribeUserCommentsRequest,
} from './generated/community';
