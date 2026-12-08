import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { Repository } from '@app/shared';
import { UserIcon } from '../../domain/userIcon';
import { REDIS_CLIENT } from '../persistence/redis.module';
import { UniqueEntityID } from '@app/shared';
import { Either, left, right } from '@app/shared';
import { UnexpectedError } from '@app/shared';

export abstract class UserIconRepository extends Repository<UserIcon> {
  abstract getAll(limit?: number, page?: number): Promise<string[]>;
}

@Injectable()
export class UserIconRedisRepository extends UserIconRepository {
  private readonly KEY_PREFIX = 'user:icon:';

  constructor(
    @Inject(REDIS_CLIENT)
    private readonly redisClient: Redis,
  ) {
    super();
  }

  private getKey(id: string): string {
    return `${this.KEY_PREFIX}${id}`;
  }

  async save(obj: UserIcon): Promise<Either<UnexpectedError, undefined>> {
    try {
      const key = this.getKey(obj.id.value);

      if (obj.imageBuffer) {
        // Store the Buffer directly as a binary string in Redis
        await this.redisClient.set(`${key}:buffer`, obj.imageBuffer);
      }

      return right(undefined);
    } catch (err) {
      return left(UnexpectedError.create(err));
    }
  }

  async findById(id: string): Promise<UserIcon | undefined> {
    const key = this.getKey(id);
    const bufferData = await this.redisClient.getBuffer(`${key}:buffer`);

    if (!bufferData) {
      return undefined;
    }

    const iconResult = UserIcon.create(UniqueEntityID.create(id), bufferData);
    if (iconResult.isLeft()) {
      return undefined;
    }

    const icon = iconResult.value;

    return icon;
  }

  async remove(id: string): Promise<boolean> {
    const key = this.getKey(id);
    const result = await this.redisClient.del(`${key}:buffer`);
    return result > 0;
  }

  async getAll(limit?: number, page?: number): Promise<string[]> {
    limit = limit ?? 10;
    page = page ?? 1;
    const start = page * limit;
    const end = start + limit - 1;

    const pattern = `${this.KEY_PREFIX}*:buffer`;
    let cursor = '0';
    const keys: string[] = [];

    do {
      const [nextCursor, batch] = await this.redisClient.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100,
      );
      cursor = nextCursor;
      keys.push(...batch);
    } while (cursor !== '0');

    keys.sort();

    const paginatedKeys = keys.slice(start, end + 1);

    if (paginatedKeys.length === 0) {
      return [];
    }

    return paginatedKeys.map((key) =>
      key.replace(this.KEY_PREFIX, '').replace(':buffer', ''),
    );
  }
}
