import { Injectable } from '@nestjs/common';
import { Community } from '../../domain/entities/community.model';
import { Action } from '../../domain/entities/action.model';
import { Cause } from '../../domain/entities/cause.model';
import { User } from '../../domain/entities/user.model';
import { CauseStatus } from '../../domain/entities/enums';
import {
  CreateCauseDto,
  CreateActionDto,
  CreateUserDto,
} from '../../presentation/dto/create-community.dto';
import { CommunityFeatureService } from './community-feature.service';
import { Either, left, right } from 'libs/shared/src/either';
import { DomainErrors, NotFoundError } from '../../domain/errors/domain-errors';

@Injectable()
export class CausesService {
  constructor(
    private readonly communityFeatureService: CommunityFeatureService,
  ) {}

  // ==========================================
  // CAUSES
  // ==========================================

  async addCause(
    id: string,
    causeDto: CreateCauseDto,
  ): Promise<Either<DomainErrors, Community>> {
    const community = await this.communityFeatureService.findCommunity(id);
    if (!community) return left(NotFoundError.create('Community', id));

    const actionEntities: Action[] = [];
    for (const a of causeDto.actions || []) {
      const actionOrError = Action.create({
        ...a,
        startDate: new Date(a.startDate),
        endDate: new Date(a.endDate),
        participants: [],
      });
      if (actionOrError.isLeft()) return left(actionOrError.value);
      if (actionOrError.isRight()) actionEntities.push(actionOrError.value);
    }

    const causeOrError = Cause.create({
      name: causeDto.name,
      description: causeDto.description,
      ubi: causeDto.ubi,
      objectives: causeDto.objectives || [],
      ods: causeDto.ods || [],
      status: causeDto.status || CauseStatus.OPEN,
      deadline: new Date(causeDto.deadline),
      actions: actionEntities,
    });
    if (causeOrError.isLeft()) return left(causeOrError.value);
    const newCause = causeOrError.value;

    const addResult = community.addCause(newCause);
    if (addResult.isLeft()) return left(addResult.value);

    return right(await this.communityFeatureService.saveAndSync(community));
  }

  async removeCause(
    id: string,
    causeId: string,
  ): Promise<Either<DomainErrors, Community>> {
    const community = await this.communityFeatureService.findCommunity(id);
    if (!community) return left(NotFoundError.create('Community', id));

    const removeResult = community.removeCause(causeId);
    if (removeResult.isLeft()) return left(removeResult.value);

    return right(await this.communityFeatureService.saveAndSync(community));
  }

  async getCauses(id: string): Promise<Either<DomainErrors, Cause[]>> {
    const community = await this.communityFeatureService.findCommunity(id);
    if (!community) return left(NotFoundError.create('Community', id));

    return right(community.causes);
  }

  async getCause(
    id: string,
    causeId: string,
  ): Promise<Either<DomainErrors, Cause>> {
    const community = await this.communityFeatureService.findCommunity(id);
    if (!community) return left(NotFoundError.create('Community', id));

    const cause = community.causes.find((c) => c.id.toString() === causeId);
    if (!cause) return left(NotFoundError.create('Cause', causeId));

    return right(cause);
  }

  async getContributors(
    id: string,
    causeId: string,
  ): Promise<Either<DomainErrors, User[]>> {
    const causeOrError = await this.getCause(id, causeId);
    if (causeOrError.isLeft()) return left(causeOrError.value);

    return right(causeOrError.value.contributors);
  }

  // ==========================================
  // ACTIONS
  // ==========================================

  async addAction(
    id: string,
    causeId: string,
    actionDto: CreateActionDto,
  ): Promise<Either<DomainErrors, Community>> {
    const community = await this.communityFeatureService.findCommunity(id);
    if (!community) return left(NotFoundError.create('Community', id));

    const actionOrError = Action.create({
      name: actionDto.name,
      description: actionDto.description,
      ubi: actionDto.ubi,
      type: actionDto.type,
      startDate: new Date(actionDto.startDate),
      endDate: new Date(actionDto.endDate),
      participants: [],
    });
    if (actionOrError.isLeft()) return left(actionOrError.value);

    const addResult = community.addActionToCause(causeId, actionOrError.value);
    if (addResult.isLeft()) return left(addResult.value);

    return right(await this.communityFeatureService.saveAndSync(community));
  }

  async removeAction(
    id: string,
    causeId: string,
    actionId: string,
  ): Promise<Either<DomainErrors, Community>> {
    const community = await this.communityFeatureService.findCommunity(id);
    if (!community) return left(NotFoundError.create('Community', id));

    const removeResult = community.removeActionFromCause(causeId, actionId);
    if (removeResult.isLeft()) return left(removeResult.value);

    return right(await this.communityFeatureService.saveAndSync(community));
  }

  async removeActionGlobal(
    id: string,
    actionId: string,
  ): Promise<Either<DomainErrors, Community>> {
    const community = await this.communityFeatureService.findCommunity(id);
    if (!community) return left(NotFoundError.create('Community', id));

    const cause = community.causes.find((c) => c.findAction(actionId));
    if (!cause) return left(NotFoundError.create('Action', actionId));

    const removeResult = community.removeActionFromCause(
      cause.id.toString(),
      actionId,
    );
    if (removeResult.isLeft()) return left(removeResult.value);

    return right(await this.communityFeatureService.saveAndSync(community));
  }

  async getActions(
    id: string,
    causeId: string,
  ): Promise<Either<DomainErrors, Action[]>> {
    const causeOrError = await this.getCause(id, causeId);
    if (causeOrError.isLeft()) return left(causeOrError.value);

    return right(causeOrError.value.actions);
  }

  async getAction(
    id: string,
    causeId: string,
    actionId: string,
  ): Promise<Either<DomainErrors, Action>> {
    const causeOrError = await this.getCause(id, causeId);
    if (causeOrError.isLeft()) return left(causeOrError.value);

    const action = causeOrError.value.findAction(actionId);
    if (!action) return left(NotFoundError.create('Action', actionId));

    return right(action);
  }

  // ==========================================
  // PARTICIPANTS
  // ==========================================

  async addParticipant(
    id: string,
    causeId: string,
    actionId: string,
    userDto: CreateUserDto,
  ): Promise<Either<DomainErrors, Community>> {
    const community = await this.communityFeatureService.findCommunity(id);
    if (!community) return left(NotFoundError.create('Community', id));

    const userOrError = User.create({ id: userDto.id, name: userDto.name });
    if (userOrError.isLeft()) return left(userOrError.value);

    const cause = community.causes.find((c) => c.id.toString() === causeId);
    if (!cause) return left(NotFoundError.create('Cause', causeId));

    const action = cause.findAction(actionId);
    if (!action) return left(NotFoundError.create('Action', actionId));

    const addResult = action.addParticipant(userOrError.value);
    if (addResult.isLeft()) return left(addResult.value);

    return right(await this.communityFeatureService.saveAndSync(community));
  }

  async removeParticipant(
    id: string,
    causeId: string,
    actionId: string,
    userId: string,
  ): Promise<Either<DomainErrors, Community>> {
    const community = await this.communityFeatureService.findCommunity(id);
    if (!community) return left(NotFoundError.create('Community', id));

    const cause = community.causes.find((c) => c.id.toString() === causeId);
    if (!cause) return left(NotFoundError.create('Cause', causeId));

    const action = cause.findAction(actionId);
    if (!action) return left(NotFoundError.create('Action', actionId));

    const removeResult = action.removeParticipant(userId);
    if (removeResult.isLeft()) return left(removeResult.value);

    return right(await this.communityFeatureService.saveAndSync(community));
  }

  async getParticipants(
    id: string,
    causeId: string,
    actionId: string,
  ): Promise<Either<DomainErrors, User[]>> {
    const actionOrError = await this.getAction(id, causeId, actionId);
    if (actionOrError.isLeft()) return left(actionOrError.value);

    return right(actionOrError.value.participants);
  }
}
