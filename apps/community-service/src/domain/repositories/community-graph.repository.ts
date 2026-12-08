import { Community } from '../entities/community.model';
import { UniqueEntityID } from '@app/shared';
import { Comment } from '../entities/comment.model';

export interface UserStats {
  members: number;
  admins: number;
}

// export interface CommunityComment {
//   messageId: string;
//   userId: string;
//   username: string;
//   content: string;
//   timestamp: string;
// }

export interface CommunityGraphRepository {
  syncCommunity(community: Community): Promise<void>;
  deleteCommunity(id: UniqueEntityID): Promise<void>;
  getUserHistory(
    userId: string,
  ): Promise<Record<string, Record<string, unknown>[]>>;
  getUserStats(): Promise<UserStats>;
  addAdminRelationship(communityId: string, adminId: string): Promise<void>;
  removeAdminRelationship(communityId: string, adminId: string): Promise<void>;
  removeUserFromAllCommunities(userId: string): Promise<void>;
  sendComment(communityId: string, comment: Comment): Promise<undefined>;
  getCommunityComments(
    communityId: string,
    limit?: number,
    offset?: number,
  ): Promise<Comment[]>;
  getUserComments(
    userId: string,
    limit?: number,
    offset?: number,
  ): Promise<Comment[]>;
}
