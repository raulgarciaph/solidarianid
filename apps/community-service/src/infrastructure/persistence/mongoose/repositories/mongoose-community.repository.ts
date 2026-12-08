import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { CommunityRepository } from '../../../../domain/repositories/community.repository';
import { CommunityMembershipRepository } from '../../../../domain/repositories/community-membership.repository';
import { PaginationOptions, PaginatedResult } from '@app/shared';
import {
  Community,
  CommunityProps,
} from '../../../../domain/entities/community.model';
import { Action } from '../../../../domain/entities/action.model';
import { Cause } from '../../../../domain/entities/cause.model';
import { Admin } from '../../../../domain/entities/admin.model';
import { User } from '../../../../domain/entities/user.model';
import { UniqueEntityID } from '@app/shared';
import { CommunityEntity } from '../schemas/community.schema';
import { AdminEntity } from '../schemas/admins.schema';
import { UserEntity } from '../schemas/user.schema';
import { CauseEntity } from '../schemas/cause.schema';
import { ActionEntity } from '../schemas/action.schema';

@Injectable()
export class MongooseCommunityRepository
  implements CommunityRepository, CommunityMembershipRepository
{
  constructor(
    @InjectModel(CommunityEntity.name)
    private readonly communityModel: Model<CommunityEntity>,
  ) {}

  async findByMemberId(userId: string): Promise<Community[]> {
    const docs = await this.communityModel
      .find({ 'members.id': userId })
      .lean()
      .exec();
    return docs.map((d) => this.fromPersistance(d));
  }

  private toPersistance(community: Community): CommunityEntity {
    const entity = new CommunityEntity();

    entity._id = community.id.value;
    entity.name = community.name;
    entity.description = community.description;
    entity.ubi = community.ubi;
    entity.creationYear = community.creationYear;
    entity.active = community.active;
    entity.bannerUrl = community.bannerUrl;

    entity.admins = community.admins.map((admin) => {
      const adminEntity = new AdminEntity();
      adminEntity.id = admin.id;
      adminEntity.name = admin.name;
      return adminEntity;
    });

    entity.members = community.members.map((member) => {
      const memberEntity = new UserEntity();
      memberEntity.id = member.id;
      memberEntity.name = member.name;
      return memberEntity;
    });

    entity.causes = community.causes.map((cause) => {
      const causeEntity = new CauseEntity();
      causeEntity._id = cause.id.value;
      causeEntity.name = cause.name;
      causeEntity.description = cause.description;
      causeEntity.ubi = cause.ubi;
      causeEntity.objectives = cause.objectives;
      causeEntity.ods = cause.ods;
      causeEntity.status = cause.status;
      causeEntity.deadline = cause.deadline;

      causeEntity.actions = cause.actions.map((action) => {
        const actionEntity = new ActionEntity();
        actionEntity._id = action.id.value;
        actionEntity.name = action.name;
        actionEntity.description = action.description;
        actionEntity.ubi = action.ubi;
        actionEntity.type = action.type;
        actionEntity.startDate = action.startDate;
        actionEntity.endDate = action.endDate;

        actionEntity.participants = action.participants.map((p) => {
          const participantEntity = new UserEntity();
          participantEntity.id = p.id;
          participantEntity.name = p.name;
          return participantEntity;
        });

        return actionEntity;
      });

      return causeEntity;
    });

    return entity;
  }

  private fromPersistance(entity: CommunityEntity): Community {
    const adminsDomain = (entity.admins || []).map((adm) => {
      const result = Admin.create({ id: adm.id, name: adm.name });
      if (result.isLeft()) throw new InternalServerErrorException(result.value);
      return (result as any).value;
    });

    const membersDomain = (entity.members || []).map((mem) => {
      const result = User.create({ id: mem.id, name: mem.name });
      if (result.isLeft()) throw new InternalServerErrorException(result.value);
      return (result as any).value;
    });

    const causesDomain = (entity.causes || []).map((cau) => {
      const causeActions = (cau.actions || []).map((acc) => {
        const participants = (acc.participants || []).map((p) => {
          const result = User.create({ id: p.id, name: p.name });
          if (result.isLeft())
            throw new InternalServerErrorException(result.value);
          return (result as any).value;
        });

        const result = Action.create(
          {
            name: acc.name,
            description: acc.description,
            ubi: acc.ubi,
            type: acc.type,
            startDate: acc.startDate,
            endDate: acc.endDate,
            participants,
          },
          UniqueEntityID.create(acc._id),
        );
        if (result.isLeft())
          throw new InternalServerErrorException(result.value);
        return (result as any).value;
      });

      const result = Cause.create(
        {
          name: cau.name,
          description: cau.description,
          ubi: cau.ubi,
          objectives: cau.objectives || [],
          ods: cau.ods || [],
          status: cau.status,
          deadline: cau.deadline,
          actions: causeActions,
        },
        UniqueEntityID.create(cau._id),
      );
      if (result.isLeft()) throw new InternalServerErrorException(result.value);
      return (result as any).value;
    });

    const props: CommunityProps = {
      name: entity.name,
      members: membersDomain,
      description: entity.description,
      ubi: entity.ubi,
      creationYear: entity.creationYear,
      active: entity.active,
      bannerUrl: entity.bannerUrl,
      admins: adminsDomain,
      causes: causesDomain,
    };

    const id = UniqueEntityID.create(entity._id);
    const communityResult = Community.create(props, id);
    if (communityResult.isLeft())
      throw new InternalServerErrorException(communityResult.value);
    return (communityResult as any).value;
  }

  async save(community: Community): Promise<Community> {
    const rawData = this.toPersistance(community);
    try {
      const saved = await this.communityModel
        .findByIdAndUpdate(rawData._id, rawData, {
          new: true,
          upsert: true,
          lean: true,
        })
        .exec();
      return this.fromPersistance(saved!);
    } catch (error) {
      throw new Error(`Error saving community: ${error}`);
    }
  }

  async findByName(name: string): Promise<Community> {
    const doc = await this.communityModel.findOne({ name }).lean().exec();
    if (doc == null) {
      throw new Error(`Community with name ${name} not found`);
    }
    return this.fromPersistance(doc);
  }

  async findById(id: UniqueEntityID): Promise<Community> {
    const doc = await this.communityModel.findById(id.value).lean().exec();

    if (doc == null) {
      throw new Error(`Community with id ${id.value} not found`);
    }

    return this.fromPersistance(doc);
  }

  async findAll(
    options?: PaginationOptions,
  ): Promise<PaginatedResult<Community>> {
    const total = await this.communityModel.countDocuments().exec();

    if (!options?.limit) {
      const entities = await this.communityModel.find().lean().exec();
      return {
        data: entities.map((e) => this.fromPersistance(e)),
        total,
        page: 1,
        limit: null,
        totalPages: null,
      };
    }

    const page = options.page ?? 1;
    const limit = options.limit;
    const skip = (page - 1) * limit;

    const entities = await this.communityModel
      .find()
      .skip(skip)
      .limit(limit)
      .lean()
      .exec();

    return {
      data: entities.map((e) => this.fromPersistance(e)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async delete(id: UniqueEntityID): Promise<void> {
    await this.communityModel.findByIdAndDelete(id.value).exec();
  }

  async isAdmin(communityId: string, adminId: string): Promise<boolean> {
    const count = await this.communityModel.countDocuments({
      _id: communityId,
      'admins.id': adminId,
    });
    return count > 0;
  }

  async removeUserFromAllCommunities(userId: string): Promise<void> {
    await this.communityModel.updateMany(
      {},
      {
        $pull: {
          admins: { id: userId },
          members: { id: userId },
        },
      },
    );
    await this.communityModel.updateMany(
      {},
      {
        $pull: {
          'causes.$[].actions.$[].participants': { id: userId },
        },
      },
    );
  }
}
