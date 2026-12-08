import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { userDocument, UserEntity } from '../../domain/schemas/userSchema';
import { UniqueEntityID } from '@app/shared';
import { User } from '../../domain/user';
import { Either, left, right } from '@app/shared';
import { UnexpectedError, ValidationUserError } from '@app/shared';
import { Repository } from '@app/shared';

export abstract class UserRepository extends Repository<User> {
  abstract findByUsername(username: string): Promise<User | undefined>;

  abstract findByEmail(email: string): Promise<User | undefined>;

  abstract getAll(limit?: number, page?: number): Promise<User[]>;

  abstract getRegistrationStats(months: number): Promise<{
    total: number;
    thisMonthCount: number;
    byMonth: { month: string; count: number }[];
  }>;
}

@Injectable()
export class UserMoongoseRepository extends UserRepository {
  constructor(
    @InjectModel(UserEntity.name)
    private readonly userModel: Model<userDocument>,
  ) {
    super();
  }

  private toPersistence(user: User): Partial<userDocument> {
    return {
      _id: user.id.value,
      name: user.name,
      surname: user.surname,
      surname2: user.surname2,
      email: user.email,
      username: user.username,
      birthdate: user.birthdate,
      userIconUrl: user.userIconUrl,
    };
  }

  private toDomain(document: userDocument): Either<ValidationUserError, User> {
    return User.create(
      document.name,
      document.surname,
      document.email,
      document.birthdate,
      document.username,
      document.surname2,
      document.userIconUrl,
      UniqueEntityID.create(document._id),
    );
  }

  async save(obj: User): Promise<Either<UnexpectedError, undefined>> {
    try {
      const persistenceUser = this.toPersistence(obj);

      await this.userModel
        .updateOne(
          { _id: persistenceUser._id },
          { $set: persistenceUser },
          { upsert: true },
        )
        .exec();

      return right(undefined);
    } catch (err) {
      return left(UnexpectedError.create(err));
    }
  }

  findByUsername(username: string): Promise<User | undefined> {
    const userDocument = this.userModel.findOne({ username }).exec();
    return userDocument.then((doc) => {
      if (doc) {
        const domainUser = this.toDomain(doc);
        if (domainUser.isRight()) {
          return domainUser.value;
        }
      }
      return undefined;
    });
  }

  findByEmail(email: string): Promise<User | undefined> {
    const userDocument = this.userModel.findOne({ email }).exec();
    return userDocument.then((doc) => {
      if (doc) {
        const domainUser = this.toDomain(doc);
        if (domainUser.isRight()) {
          return domainUser.value;
        }
      }
      return undefined;
    });
  }

  findById(id: string): Promise<User | undefined> {
    const userDocument = this.userModel.findById(id).exec();
    return userDocument.then((doc) => {
      if (doc) {
        const domainUser = this.toDomain(doc);
        if (domainUser.isRight()) {
          return domainUser.value;
        }
      }
      return undefined;
    });
  }

  remove(id: string): Promise<boolean> {
    return this.userModel
      .deleteOne({ _id: id })
      .exec()
      .then((result) => result.deletedCount === 1);
  }

  getAll(limit?: number, page?: number): Promise<User[]> {
    limit = limit ?? 10;
    page = page ?? 0;

    return this.userModel
      .find()
      .limit(limit)
      .skip(page)
      .exec()
      .then((docs) =>
        docs.reduce<User[]>((users, doc) => {
          const domainUser = this.toDomain(doc);
          if (domainUser.isRight()) {
            users.push(domainUser.value);
          }

          return users;
        }, []),
      );
  }

  async getRegistrationStats(months: number): Promise<{
    total: number;
    thisMonthCount: number;
    byMonth: { month: string; count: number }[];
  }> {
    const now = new Date();
    const startDate = new Date(
      now.getFullYear(),
      now.getMonth() - (months - 1),
      1,
    );

    const [total, monthlyResult] = await Promise.all([
      this.userModel.countDocuments().exec(),
      this.userModel
        .aggregate<{ _id: { year: number; month: number }; count: number }>([
          { $match: { createdAt: { $gte: startDate } } },
          {
            $group: {
              _id: {
                year: { $year: '$createdAt' },
                month: { $month: '$createdAt' },
              },
              count: { $sum: 1 },
            },
          },
        ])
        .exec(),
    ]);

    const monthCounts: Record<string, number> = {};
    for (let i = months - 1; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthCounts[key] = 0;
    }

    for (const entry of monthlyResult) {
      const key = `${entry._id.year}-${String(entry._id.month).padStart(2, '0')}`;
      if (key in monthCounts) {
        monthCounts[key] = entry.count;
      }
    }

    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const thisMonthCount = monthCounts[currentMonthKey] ?? 0;

    return {
      total,
      thisMonthCount,
      byMonth: Object.entries(monthCounts).map(([month, count]) => ({
        month,
        count,
      })),
    };
  }
}
