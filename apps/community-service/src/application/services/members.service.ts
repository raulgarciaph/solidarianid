import { Injectable, Inject } from '@nestjs/common';
import { User } from '../../domain/entities/user.model';
import { Admin } from '../../domain/entities/admin.model';
import type { CommunityRepository } from '../../domain/repositories/community.repository';
import type { CommunityMembershipRepository } from '../../domain/repositories/community-membership.repository';
import type { CommunityGraphRepository } from '../../domain/repositories/community-graph.repository';
import { Community } from '../../domain/entities/community.model';
import { CreateUserDto } from '../../presentation/dto/create-community.dto';
import { CommunityFeatureService } from './community-feature.service';
import { Either, left, right } from 'libs/shared/src/either';
import { DomainErrors, NotFoundError } from '../../domain/errors/domain-errors';

@Injectable()
export class MembersService {
  constructor(
    @Inject('COMMUNITY_REPO')
    private readonly communityRepository: CommunityRepository,
    @Inject('MEMBERSHIP_REPO')
    private readonly membershipRepository: CommunityMembershipRepository,
    @Inject('GRAPH_REPO')
    private readonly graphRepository: CommunityGraphRepository,
    private readonly communityFeatureService: CommunityFeatureService,
  ) {}

  // ==========================================
  // MEMBERS
  // ==========================================

  async addMember(
    id: string,
    userDto: CreateUserDto,
  ): Promise<Either<DomainErrors, Community>> {
    const community = await this.communityFeatureService.findCommunity(id);
    if (!community) return left(NotFoundError.create('Community', id));

    const userOrError = User.create({ id: userDto.id, name: userDto.name });
    if (userOrError.isLeft()) return left(userOrError.value);

    const addResult = community.addMember(userOrError.value);
    if (addResult.isLeft()) return left(addResult.value);

    return right(await this.communityFeatureService.saveAndSync(community));
  }

  async removeMember(
    id: string,
    memberId: string,
  ): Promise<Either<DomainErrors, Community>> {
    const community = await this.communityFeatureService.findCommunity(id);
    if (!community) return left(NotFoundError.create('Community', id));

    const isAdmin = community.admins.some((a) => a.id === memberId);
    if (isAdmin) {
      const removeAdminResult = community.removeAdmin(memberId);
      if (removeAdminResult.isLeft()) return left(removeAdminResult.value);

      await this.graphRepository.removeAdminRelationship(id, memberId);
    }

    const removeMemberResult = community.removeMember(memberId);
    if (removeMemberResult.isLeft()) return left(removeMemberResult.value);

    return right(await this.communityFeatureService.saveAndSync(community));
  }

  async getMembers(id: string): Promise<Either<DomainErrors, User[]>> {
    const community = await this.communityFeatureService.findCommunity(id);
    if (!community) return left(NotFoundError.create('Community', id));

    return right(community.members);
  }

  // ==========================================
  // ADMINS
  // ==========================================

  async addAdmin(
    id: string,
    userDto: CreateUserDto,
  ): Promise<Either<DomainErrors, Community>> {
    const community = await this.communityFeatureService.findCommunity(id);
    if (!community) return left(NotFoundError.create('Community', id));

    const adminOrError = Admin.create({ id: userDto.id, name: userDto.name });
    if (adminOrError.isLeft()) return left(adminOrError.value);

    const addAdminResult = community.addAdmin(adminOrError.value);
    if (addAdminResult.isLeft()) return left(addAdminResult.value);

    const isAlreadyMember = community.members.some((m) => m.id === userDto.id);
    if (!isAlreadyMember) {
      const userOrError = User.create({ id: userDto.id, name: userDto.name });
      if (userOrError.isLeft()) return left(userOrError.value);

      const addMemberResult = community.addMember(userOrError.value);
      if (addMemberResult.isLeft()) return left(addMemberResult.value);
    }

    const savedCommunity = await this.communityRepository.save(community);

    try {
      await this.graphRepository.addAdminRelationship(id, userDto.id);
    } catch (error) {
      console.error('Neo4j sync error (addAdmin):', error);
    }

    if (!isAlreadyMember) {
      try {
        await this.graphRepository.syncCommunity(savedCommunity);
      } catch (error) {
        console.error('Neo4j sync error (addMember via addAdmin):', error);
      }
    }

    return right(savedCommunity);
  }

  async removeAdmin(
    id: string,
    adminId: string,
  ): Promise<Either<DomainErrors, Community>> {
    const community = await this.communityFeatureService.findCommunity(id);
    if (!community) return left(NotFoundError.create('Community', id));

    const removeAdminResult = community.removeAdmin(adminId);
    if (removeAdminResult.isLeft()) return left(removeAdminResult.value);

    const savedCommunity = await this.communityRepository.save(community);

    try {
      await this.graphRepository.removeAdminRelationship(id, adminId);
    } catch (error) {
      console.error('Neo4j sync error (removeAdmin):', error);
    }

    return right(savedCommunity);
  }

  // ==========================================
  // SYSTEM
  // ==========================================

  async handleUserDeleted(userId: string): Promise<void> {
    try {
      await this.graphRepository.removeUserFromAllCommunities(userId);
    } catch (error) {
      console.log(`Error cleaning Neo4j: ${error}`);
    }
    try {
      await this.membershipRepository.removeUserFromAllCommunities(userId);
      console.log(`Mongo references cleaned for: ${userId}`);
    } catch (error) {
      console.log(`Error cleaning Mongo: ${error}`);
    }
  }
}
