import { Resolver, Query, Mutation, Args, ID, Context } from '@nestjs/graphql';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UserService } from '../../application/services/user.service';
import { PasswordService } from '../../application/services/password.service';
import { UserIconService } from '../../application/services/userIcon.service';
import { User } from '../../domain/user';
import { UserType } from '../graphQL/user.type';
import { UserNameType } from '../graphQL/user-name.type';
import { UserStatsType } from '../graphQL/user-stats.type';
import { PaginationInput } from '../graphQL/pagination.input';

@Resolver(() => UserType)
export class UserResolver {
  constructor(
    private readonly userService: UserService,
    private readonly passwordService: PasswordService,
    private readonly userIconService: UserIconService,
  ) {}

  private mapToUserType(user: User, baseUrl?: string): UserType {
    const name: UserNameType = {
      name: user.name,
      surname: user.surname,
      surname2: user.surname2,
    };
    return {
      id: user.id.value,
      name,
      email: user.email,
      username: user.username,
      birthdate: user.birthdate.toISOString(),
      userIconUrl: user.userIconUrl,
      location: baseUrl ? `${baseUrl}/users/${user.id.value}` : undefined,
    };
  }

  @Query(() => UserStatsType, {
    name: 'userStats',
    description: 'Get user statistics for the dashboard',
  })
  async getStats(): Promise<UserStatsType> {
    return this.userService.getStats();
  }

  @Query(() => UserType, {
    name: 'userByUsername',
    description: 'Get a user by their unique username',
  })
  async findByUsername(@Args('username') username: string): Promise<UserType> {
    const user = await this.userService.findByUsername(username);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.mapToUserType(user);
  }

  @Query(() => [UserType], {
    name: 'users',
    description: 'Get all users with optional pagination',
  })
  async getAll(
    @Args('pagination', { nullable: true }) pagination: PaginationInput,
    @Context()
    context: { req: { protocol: string; get: (h: string) => string } },
  ): Promise<UserType[]> {
    const users = await this.userService.getAll({
      page: pagination?.page ?? 0,
      limit: pagination?.limit ?? 10,
    });
    const req = context.req;
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    return users.map((user) => this.mapToUserType(user, baseUrl));
  }

  @Mutation(() => Boolean, {
    name: 'deleteUser',
    description: 'Permanently delete a user by ID',
  })
  async deleteUser(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<boolean> {
    const user = await this.userService.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const result = await this.userService.remove(id);
    if (!result) {
      throw new BadRequestException('User could not be deleted');
    }

    await this.passwordService.removePassword(user.email);
    await this.userIconService.deleteIcon(id);

    return true;
  }
}
