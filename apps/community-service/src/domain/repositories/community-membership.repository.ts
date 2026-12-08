export interface CommunityMembershipRepository {
  isAdmin(communityId: string, adminId: string): Promise<boolean>;
  removeUserFromAllCommunities(userId: string): Promise<void>;
}
