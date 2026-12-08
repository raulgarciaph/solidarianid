import { Metadata } from '@grpc/grpc-js';
import { Observable } from 'rxjs';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  surname: string;
  surname2?: string;
  email: string;
  username: string;
  birthdate: string;
  password: string;
}

export interface UserProfile {
  id: string;
  name: string;
  surname: string;
  surname2?: string;
  email: string;
  username: string;
  birthdate: string;
  userIconUrl?: string;
}

export interface LoginResponse {
  accessToken: string;
  user: UserProfile;
}

export type MeRequest = Record<never, never>;

export interface GetUserByIdRequest {
  id: string;
}

export interface GetUserByUsernameRequest {
  username: string;
}

export interface UpdateUserRequest {
  name?: string;
  surname?: string;
  surname2?: string;
  username?: string;
  birthdate?: string;
}

export interface GoogleLoginRequest {
  email: string;
  googleId: string;
  name: string;
  surname: string;
  picture: string;
  birthdate?: string;
}

export interface SendCommentRequest {
  communityId: string;
  content: string;
}

export interface SendCommentResponse {
  id: string;
  content: string;
  userId: string;
  username: string;
  timestamp: string;
}

export interface RequestAcceptedResponse {
  success: boolean;
  message: string;
  requestId?: string;
}

export interface CommunityDataRequest {
  name: string;
  description: string;
  ubi: string;
  bannerUrl?: string;
}

export interface RequestCreateCommunityRequest {
  userId: string;
  userName: string;
  userEmail: string;
  communityData: CommunityDataRequest;
}

export interface RequestJoinCommunityRequest {
  communityId: string;
  userId: string;
  name: string;
}

export interface RequestAdminRoleRequest {
  communityId: string;
  userId: string;
  requestedBy: string;
}

export interface RequestCreateCauseRequest {
  communityId: string;
  requesterId: string;
  name: string;
  description: string;
  ubi: string;
  deadline: string;
  objectives: string[];
  ods: string[];
}

export interface ActionDataRequest {
  name: string;
  description: string;
  ubi: string;
  type: string;
  startDate: string;
  endDate: string;
}

export interface RequestCreateActionRequest {
  communityId: string;
  causeId: string;
  requesterId: string;
  actionData: ActionDataRequest;
}

export interface RequestJoinActionRequest {
  communityId: string;
  causeId: string;
  actionId: string;
  userId: string;
}

export interface UserServiceClient {
  login(data: LoginRequest, metadata?: Metadata): Observable<LoginResponse>;
  me(data: MeRequest, metadata?: Metadata): Observable<UserProfile>;
  loginWithGoogle(
    data: GoogleLoginRequest,
    metadata?: Metadata,
  ): Observable<LoginResponse>;
  Register(
    data: RegisterRequest,
    metadata?: Metadata,
  ): Observable<LoginResponse>;
  getUserById(
    data: GetUserByIdRequest,
    metadata?: Metadata,
  ): Observable<UserProfile>;
  getUserByUsername(
    data: GetUserByUsernameRequest,
    metadata?: Metadata,
  ): Observable<UserProfile>;
  updateUser(
    data: UpdateUserRequest,
    metadata?: Metadata,
  ): Observable<UserProfile>;
  sendComment(
    data: SendCommentRequest,
    metadata?: Metadata,
  ): Observable<SendCommentResponse>;
  requestCreateCommunity(
    data: RequestCreateCommunityRequest,
    metadata?: Metadata,
  ): Observable<RequestAcceptedResponse>;
  requestJoinCommunity(
    data: RequestJoinCommunityRequest,
    metadata?: Metadata,
  ): Observable<RequestAcceptedResponse>;
  requestAddAdmin(
    data: RequestAdminRoleRequest,
    metadata?: Metadata,
  ): Observable<RequestAcceptedResponse>;
  requestRemoveAdmin(
    data: RequestAdminRoleRequest,
    metadata?: Metadata,
  ): Observable<RequestAcceptedResponse>;
  requestCreateCause(
    data: RequestCreateCauseRequest,
    metadata?: Metadata,
  ): Observable<RequestAcceptedResponse>;
  requestCreateAction(
    data: RequestCreateActionRequest,
    metadata?: Metadata,
  ): Observable<RequestAcceptedResponse>;
  requestJoinAction(
    data: RequestJoinActionRequest,
    metadata?: Metadata,
  ): Observable<RequestAcceptedResponse>;
}
