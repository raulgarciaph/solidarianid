import { Injectable } from '@nestjs/common';
import { UserIconRepository } from '../../infrastructure/repositories/userIconRedisRepository';
import { UserIcon } from '../../domain/userIcon';
import { UniqueEntityID } from '@app/shared';
import { ValidationUserIconError } from '@app/shared';
import { Either, right } from '@app/shared';
import { PaginationDTO } from '../../presentation/dtos/paginationDTO';

@Injectable()
export class UserIconService {
  constructor(private readonly userIconRepository: UserIconRepository) {}

  async uploadIcon(
    userId: string,
    imageBuffer: Buffer,
  ): Promise<Either<ValidationUserIconError, UserIcon>> {
    const userIconResult = UserIcon.create(
      UniqueEntityID.create(userId),
      imageBuffer,
    );

    if (userIconResult.isLeft()) {
      return userIconResult;
    }

    const userIcon = userIconResult.value;
    await this.userIconRepository.save(userIcon);
    return right(userIcon);
  }

  async getIconByUserId(userId: string): Promise<UserIcon | undefined> {
    const icon = await this.userIconRepository.findById(userId);
    return icon;
  }

  async deleteIcon(userId: string): Promise<boolean> {
    const deleted = await this.userIconRepository.remove(userId);
    return deleted;
  }

  async getAllIcons(paginationDTO?: PaginationDTO): Promise<string[]> {
    return this.userIconRepository.getAll(
      paginationDTO?.limit ?? 100,
      paginationDTO?.page ?? 0,
    );
  }
}
