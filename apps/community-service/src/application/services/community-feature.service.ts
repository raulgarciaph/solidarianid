import { Injectable, Inject } from '@nestjs/common';
import { Community } from '../../domain/entities/community.model';
import { Action } from '../../domain/entities/action.model';
import { Cause } from '../../domain/entities/cause.model';
import { Admin } from '../../domain/entities/admin.model';
import { User } from '../../domain/entities/user.model';
import type { CommunityRepository } from '../../domain/repositories/community.repository';
import type { CommunityMembershipRepository } from '../../domain/repositories/community-membership.repository';
import type {
  CommunityGraphRepository,
  UserStats,
} from '../../domain/repositories/community-graph.repository';
import type {
  PaginationOptions,
  PaginatedResult,
  DomainEvent,
} from '@app/shared';
import { UniqueEntityID } from '@app/shared';
import type { MessageBusPort } from '../../domain/ports/message-bus.port';
import { MemberJoinedCommunityEvent } from '../../domain/events/producer/member-joined-community.event';
import { MemberLeftCommunityEvent } from '../../domain/events/producer/member-left-community.event';
import { CommunityNameChangedEvent } from '../../domain/events/producer/community-name-changed.event';
import { ActionType, CauseStatus } from '../../domain/entities/enums';
import {
  CreateCommunityDto,
  UpdateCommunityDto,
} from '../../presentation/dto/create-community.dto';
import { CommunityBannerRepository } from '../../infrastructure/persistence/redis/repositories/communityBannerRedis.repository';

import { Either, left, right } from 'libs/shared/src/either';
import {
  DomainErrors,
  NotFoundError,
  UnexpectedError,
} from '../../domain/errors/domain-errors';

@Injectable()
export class CommunityFeatureService {
  constructor(
    @Inject('COMMUNITY_REPO')
    private readonly communityRepository: CommunityRepository,
    @Inject('MEMBERSHIP_REPO')
    private readonly membershipRepository: CommunityMembershipRepository,
    @Inject('GRAPH_REPO')
    private readonly graphRepository: CommunityGraphRepository,
    private readonly bannerRepository: CommunityBannerRepository,
    @Inject('MESSAGE_BUS')
    private readonly messageBus: MessageBusPort,
  ) {}

  // ==========================================
  // CREATION AND RETRIEVAL
  // ==========================================

  async create(
    data: CreateCommunityDto,
  ): Promise<Either<DomainErrors, Community>> {
    const actionEntities: Action[] = [];
    for (const causeRaw of data.causes || []) {
      for (const actionRaw of causeRaw.actions || []) {
        const actionOrError = Action.create({
          name: actionRaw.name,
          description: actionRaw.description,
          ubi: actionRaw.ubi,
          type: actionRaw.type || ActionType.OTHER,
          startDate: new Date(actionRaw.startDate),
          endDate: new Date(actionRaw.endDate),
          participants: [],
        });
        if (actionOrError.isLeft()) {
          return left(actionOrError.value);
        }
        if (actionOrError.isRight()) {
          actionEntities.push(actionOrError.value);
        }
      }
    }

    const causeEntities: Cause[] = [];
    for (const causeRaw of data.causes || []) {
      const causeOrError = Cause.create({
        name: causeRaw.name,
        description: causeRaw.description,
        ubi: causeRaw.ubi,
        objectives: causeRaw.objectives || [],
        ods: causeRaw.ods || [],
        status: causeRaw.status || CauseStatus.OPEN,
        deadline: new Date(causeRaw.deadline),
        actions: actionEntities,
      });
      if (causeOrError.isLeft()) {
        return left(causeOrError.value);
      }
      if (causeOrError.isRight()) {
        causeEntities.push(causeOrError.value);
      }
    }

    const adminEntities: Admin[] = [];
    for (const admin of data.admins || []) {
      const adminOrError = Admin.create({ id: admin.id, name: admin.name });
      if (adminOrError.isLeft()) {
        return left(adminOrError.value);
      }
      if (adminOrError.isRight()) {
        adminEntities.push(adminOrError.value);
      }
    }

    const memberEntities: User[] = [];
    for (const admin of data.admins || []) {
      const userOrError = User.create({ id: admin.id, name: admin.name });
      if (userOrError.isLeft()) {
        return left(userOrError.value);
      }
      if (userOrError.isRight()) {
        memberEntities.push(userOrError.value);
      }
    }

    const communityOrError = Community.create({
      name: data.name,
      description: data.description,
      ubi: data.ubi,
      creationYear: new Date(),
      admins: adminEntities,
      members: memberEntities,
      causes: causeEntities,
      active: true,
      bannerUrl: data.bannerUrl || '',
    });
    if (communityOrError.isLeft()) {
      return left(communityOrError.value);
    }

    const newCommunity = communityOrError.value;
    const pendingEvents = newCommunity.pullDomainEvents();
    const savedCommunity = await this.communityRepository.save(newCommunity);
    try {
      await this.graphRepository.syncCommunity(savedCommunity);
      await this.dispatchEvents(pendingEvents);
      return right(savedCommunity);
    } catch (error) {
      console.error('Error in Neo4j. Starting Rollback', error);
      await this.communityRepository.delete(savedCommunity.id);
      return left(UnexpectedError.create(error));
    }

    // await this.dispatchEvents(pendingEvents);
    // return savedCommunity;
  }

  async findAll(
    options?: PaginationOptions,
  ): Promise<PaginatedResult<Community>> {
    return this.communityRepository.findAll(options);
  }

  async findOne(id: string): Promise<Either<DomainErrors, Community>> {
    const community = await this.findCommunity(id);

    if (!community) {
      return left(NotFoundError.create('Community', id));
    }
    return right(community);
  }

  async findByName(name: string): Promise<Either<DomainErrors, Community>> {
    const community = await this.communityRepository.findByName(name);
    if (!community) {
      return left(NotFoundError.create('Community', name));
    }
    return right(community);
  }

  async checkIsAdmin(communityId: string, adminId: string): Promise<boolean> {
    return this.membershipRepository.isAdmin(communityId, adminId);
  }

  async getUserHistory(userId: string) {
    try {
      const graphHistory = await this.graphRepository.getUserHistory(userId);
      if (Object.keys(graphHistory).length > 0) {
        return graphHistory;
      }
    } catch (error) {
      console.warn(
        'Neo4j getUserHistory failed, falling back to MongoDB:',
        (error as Error).message,
      );
    }

    // MongoDB fallback: query communities where user is a member
    const communities = await this.communityRepository.findByMemberId(userId);
    const result: Record<
      string,
      Array<{ id: string; name: string; description: string }>
    > = {};

    const memberCommunities = communities.filter(
      (c) => !c.admins.some((a) => a.id === userId),
    );
    const adminCommunities = communities.filter((c) =>
      c.admins.some((a) => a.id === userId),
    );

    if (memberCommunities.length > 0) {
      result['MEMBER'] = memberCommunities.map((c) => ({
        id: c.id.value,
        name: c.name,
        description: c.description,
      }));
    }

    if (adminCommunities.length > 0) {
      result['ADMINISTERS'] = adminCommunities.map((c) => ({
        id: c.id.value,
        name: c.name,
        description: c.description,
      }));
    }

    return result;
  }

  // ==========================================
  // UPDATE AND DELETE
  // ==========================================

  async update(
    id: string,
    data: UpdateCommunityDto,
  ): Promise<Either<DomainErrors, Community>> {
    const community = await this.findCommunity(id);

    if (!community) {
      return left(NotFoundError.create('Community', id));
    }

    if (data.name) {
      const result = community.changeName(data.name);
      if (result.isLeft()) return left(result.value);
    }
    if (data.description) {
      const result = community.changeDescription(data.description);
      if (result.isLeft()) return left(result.value);
    }
    if (data.ubi) {
      const result = community.changeUbi(data.ubi);
      if (result.isLeft()) return left(result.value);
    }
    if (data.bannerUrl !== undefined) {
      const result = community.changeBannerUrl(data.bannerUrl);
      if (result.isLeft()) return left(result.value);
    }

    return right(await this.saveAndSync(community));
  }

  async updateBannerUrl(
    id: string,
    url: string,
  ): Promise<Either<DomainErrors, Community>> {
    const community = await this.findCommunity(id);

    if (!community) {
      return left(NotFoundError.create('Community', id));
    }

    const result = community.changeBannerUrl(url);
    if (result.isLeft()) return left(result.value);
    return right(await this.communityRepository.save(community));
  }

  async delete(id: string): Promise<Either<DomainErrors, void>> {
    const communityOrError = await this.findCommunity(id);

    if (!communityOrError) return left(NotFoundError.create('Community', id));

    try {
      const uniqueId = UniqueEntityID.create(id);
      await this.communityRepository.delete(uniqueId);
      await this.graphRepository.deleteCommunity(uniqueId);
      await this.bannerRepository.remove(id);
      return right(undefined);
    } catch (error) {
      console.error('Error deleting node in Neo4j:', error);
      return left(UnexpectedError.create(error));
    }
  }

  // ==========================================
  // STATS
  // ==========================================

  async getStats(): Promise<{
    communities: number;
    causes: number;
    actions: number;
    members: number;
    admins: number;
    odsCounts: Record<string, number>;
    userStats: UserStats;
  }> {
    const { data: communities, total: totalCommunities } =
      await this.communityRepository.findAll();

    let totalCauses = 0;
    let totalActions = 0;
    let totalMembers = 0;
    let totalAdmins = 0;
    const odsCounts: Record<string, number> = {};

    for (const community of communities) {
      totalMembers += community.members?.length || 0;
      totalAdmins += community.admins?.length || 0;

      const causes = community.causes || [];
      totalCauses += causes.length;

      for (const cause of causes) {
        totalActions += cause.actions?.length || 0;
        for (const ods of cause.ods || []) {
          odsCounts[ods] = (odsCounts[ods] || 0) + 1;
        }
      }
    }

    let neo4jUserStats = { members: totalMembers, admins: totalAdmins };
    try {
      neo4jUserStats = await this.graphRepository.getUserStats();
    } catch (error) {
      console.warn(
        'Error fetching stats from Neo4j, falling back to MongoDB:',
        (error as Error).message,
      );
    }

    return {
      communities: totalCommunities,
      causes: totalCauses,
      actions: totalActions,
      members: neo4jUserStats.members,
      admins: neo4jUserStats.admins,
      odsCounts,
      userStats: neo4jUserStats,
    };
  }

  // ==========================================
  // SHARED HELPERS (used by feature services)
  // ==========================================

  async findCommunity(id: string): Promise<Community | null> {
    const uuid = UniqueEntityID.create(id);
    return await this.communityRepository.findById(uuid);
  }

  async saveAndSync(community: Community): Promise<Community> {
    const pendingEvents = community.pullDomainEvents();
    const savedCommunity = await this.communityRepository.save(community);
    try {
      await this.graphRepository.syncCommunity(savedCommunity);
      await this.dispatchEvents(pendingEvents);
    } catch (error) {
      console.error('Error syncing update with Neo4j:', error);
    }
    return savedCommunity;
  }

  private async dispatchEvents(events: DomainEvent[]): Promise<void> {
    for (const event of events) {
      // 1. Publicación normal a su topic específico (para otros microservicios)
      if (event instanceof CommunityNameChangedEvent) {
        await this.messageBus.publish('community.name.changed', {
          communityId: event.aggregateId,
          newName: event.newName,
        });
      } else if (event instanceof MemberJoinedCommunityEvent) {
        await this.messageBus.publish('community.member.joined', {
          communityId: event.aggregateId,
          memberId: event.memberId,
          memberName: event.memberName,
        });
      } else if (event instanceof MemberLeftCommunityEvent) {
        await this.messageBus.publish('community.member.left', {
          communityId: event.aggregateId,
          memberId: event.memberId,
        });
      }

      // 2. Publicación al topic de Event Sourcing (para event-storage)
      await this.messageBus.publish('community.events.es', {
        aggregateType: 'Community',
        aggregateId: event.aggregateId,
        eventType: event.constructor.name,
        occurredOn: event.occurredOn,
        payload: { ...event },
      });
    }
  }

  async applyRollback(
    id: string,
    state: { name?: string; members: Array<{ id: string; name: string }> },
  ): Promise<Either<DomainErrors, void>> {
    const community = await this.findCommunity(id);
    if (!community) {
      return left(NotFoundError.create('Community', id));
    }

    // Reconstruir miembros como entidades User
    const memberEntities: User[] = [];
    for (const m of state.members) {
      const userOrError = User.create({ id: m.id, name: m.name });
      if (userOrError.isLeft()) return left(userOrError.value);
      memberEntities.push(userOrError.value);
    }

    // Aplicar el estado reconstruido (silenciosamente, sin emitir eventos)
    community['props'].members = memberEntities;
    if (state.name) {
      community['props'].name = state.name;
    }

    // Guardar sin pasar por dispatchEvents (evitamos bucle infinito)
    await this.communityRepository.save(community);
    try {
      await this.graphRepository.syncCommunity(community);
    } catch (error) {
      console.error('Error syncing rollback with Neo4j:', error);
    }

    return right(undefined);
  }
}
