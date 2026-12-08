import { Injectable } from '@nestjs/common';
import { UserRepository } from '../../infrastructure/repositories/userMoongoseRepository';
import { User } from '../../domain/user';
import { Either, left, right } from '@app/shared';
import { ConflictError, NotFoundError, ValidationUserError } from '@app/shared';
import { Name } from '../../domain/name';
import { PaginationDTO } from '../../presentation/dtos/paginationDTO';

@Injectable()
export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async create(
    name: string,
    surname: string,
    email: string,
    birthdate: Date,
    username: string,
    surname2?: string,
  ): Promise<Either<ValidationUserError | ConflictError, User>> {
    if (await this.findByUsername(username)) {
      return left(ConflictError.create('Username already exists'));
    }
    if (await this.findByEmail(email)) {
      return left(ConflictError.create('Email already exists'));
    }

    const user = User.create(
      name,
      surname,
      email,
      birthdate,
      username,
      surname2,
    );
    if (user.isLeft()) {
      return user;
    }
    await this.userRepository.save(user.value);
    return user;
  }

  async update(
    id: string,
    name?: string,
    surname?: string,
    birthdate?: Date,
    username?: string,
    surname2?: string,
    iconUrl?: string,
  ): Promise<Either<NotFoundError | ValidationUserError, User>> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      return left(NotFoundError.create(`User not found with id ${id}`));
    }

    const shouldUpdateName =
      name !== undefined || surname !== undefined || surname2 !== undefined;

    if (shouldUpdateName) {
      const nextName = Name.create(
        name ?? user.name,
        surname ?? user.surname,
        surname2 !== undefined ? surname2 : user.surname2,
      );

      if (nextName.isLeft()) {
        return left(
          ValidationUserError.create(
            nextName.value.errorMessage ?? 'Name format is invalid',
          ),
        );
      }

      user.name = nextName.value;
    }

    if (birthdate !== undefined && !Number.isNaN(birthdate.getTime())) {
      user.birthdate = birthdate;
    }
    if (username !== undefined) user.username = username;
    if (iconUrl !== undefined) user.userIconUrl = iconUrl;

    await this.userRepository.save(user);
    return right(user);
  }

  async remove(id: string): Promise<boolean> {
    return this.userRepository.remove(id);
  }

  async findById(id: string): Promise<User | undefined> {
    return this.userRepository.findById(id);
  }

  async findByUsername(username: string): Promise<User | undefined> {
    return this.userRepository.findByUsername(username);
  }

  async findByEmail(email: string): Promise<User | undefined> {
    return this.userRepository.findByEmail(email);
  }

  async getAll(paginationDTO?: PaginationDTO): Promise<User[]> {
    return this.userRepository.getAll(
      paginationDTO?.limit ?? 100,
      paginationDTO?.page ?? 0,
    );
  }

  /// //////////////////////////////////
  // STATS FOR FRONTEND DASHBOARD
  /// //////////////////////////////////

  async getStats(): Promise<{
    total: number;
    thisMonth: number;
    registrationsByMonth: { month: string; count: number }[];
  }> {
    const { total, thisMonthCount, byMonth } =
      await this.userRepository.getRegistrationStats(6);

    return {
      total,
      thisMonth: thisMonthCount,
      registrationsByMonth: byMonth,
    };
  }
}
