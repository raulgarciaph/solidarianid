import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { CommunityBanner } from '../../../../domain/entities/banner.model';
import { UniqueEntityID } from '@app/shared';
import { REDIS_CLIENT } from '../redis.module';

export abstract class CommunityBannerRepository {
  abstract save(banner: CommunityBanner): Promise<void>;
  abstract findById(communityId: string): Promise<CommunityBanner | undefined>;
  abstract remove(communityId: string): Promise<boolean>;
  abstract getAll(): Promise<CommunityBanner[]>;
}

@Injectable()
export class CommunityBannerRedisRepository extends CommunityBannerRepository {
  private readonly KEY_PREFIX = 'community:banner:';

  constructor(
    @Inject(REDIS_CLIENT)
    private readonly redisClient: Redis,
  ) {
    super();
  }

  private getKey(id: string): string {
    return `${this.KEY_PREFIX}${id}`;
  }

  async save(obj: CommunityBanner): Promise<void> {
    const key = this.getKey(obj.communityId);

    if (obj.imageBuffer) {
      // Store the Buffer directly as a binary string in Redis
      await this.redisClient.set(`${key}:buffer`, obj.imageBuffer);
    }
  }

  async findById(communityId: string): Promise<CommunityBanner | undefined> {
    const key = this.getKey(communityId);
    const bufferData = await this.redisClient.getBuffer(`${key}:buffer`);

    if (!bufferData) {
      return undefined;
    }

    return new CommunityBanner(
      {
        communityId,
        imageBuffer: bufferData,
      },
      UniqueEntityID.create(communityId),
    );
  }

  async remove(communityId: string): Promise<boolean> {
    const key = this.getKey(communityId);
    const result = await this.redisClient.del(`${key}:buffer`);
    return result > 0;
  }

  async getAll(): Promise<CommunityBanner[]> {
    const pattern = `${this.KEY_PREFIX}*:buffer`;
    const keys = await this.redisClient.keys(pattern);

    if (keys.length === 0) {
      return [];
    }

    const banners: CommunityBanner[] = [];

    for (const key of keys) {
      const communityId = key
        .replace(this.KEY_PREFIX, '')
        .replace(':buffer', '');
      const bufferData = await this.redisClient.getBuffer(key);
      if (bufferData) {
        banners.push(
          new CommunityBanner(
            {
              communityId,
              imageBuffer: bufferData,
            },
            UniqueEntityID.create(communityId),
          ),
        );
      }
    }

    return banners;
  }
}
