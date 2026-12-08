import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CommunityBanner } from '../../domain/entities/banner.model';
import { UniqueEntityID } from '@app/shared';
import { CommunityBannerRepository } from '../../infrastructure/persistence/redis/repositories/communityBannerRedis.repository';
import { CommunityFeatureService } from './community-feature.service';
import { Either, left, right } from 'libs/shared/src/either';
import {
  DomainErrors,
  ValidationError,
  NotFoundError,
} from '../../domain/errors/domain-errors';

@Injectable()
export class CommunityBannerService {
  private readonly MAX_SIZE_MB = 4;

  private readonly MAX_SIZE_BYTES = this.MAX_SIZE_MB * 1024 * 1024;

  constructor(
    private readonly bannerRepository: CommunityBannerRepository,
    private readonly communitiesService: CommunityFeatureService,
    private readonly configService: ConfigService,
  ) {}

  async uploadBanner(
    communityId: string,
    imageBuffer: Buffer,
  ): Promise<Either<DomainErrors, CommunityBanner>> {
    if (!Buffer.isBuffer(imageBuffer)) {
      return left(ValidationError.create('Invalid image buffer format'));
    }
    if (imageBuffer.length >= this.MAX_SIZE_BYTES) {
      return left(
        ValidationError.create(
          `Image size exceeds maximum allowed size of ${this.MAX_SIZE_MB}MB`,
        ),
      );
    }

    const banner = new CommunityBanner(
      { communityId, imageBuffer },
      UniqueEntityID.create(communityId),
    );

    await this.bannerRepository.save(banner);
    const host = this.configService.get<string>(
      'COMMUNITY_SERVICE_HOST',
      'localhost',
    );
    const port = this.configService.get<string>(
      'COMMUNITY_SERVICE_PORT',
      '3004',
    );
    const publicUrl = `http://${host}:${port}/communities/${communityId}/banner`;
    const updateResult = await this.communitiesService.updateBannerUrl(
      communityId,
      publicUrl,
    );
    if (updateResult.isLeft()) return left(updateResult.value);
    return right(banner);
  }

  async getBannerByCommunityId(
    communityId: string,
  ): Promise<Either<DomainErrors, CommunityBanner>> {
    const banner = await this.bannerRepository.findById(communityId);
    if (!banner) return left(NotFoundError.create('Banner', communityId));

    return right(banner);
  }

  async hasBanner(communityId: string): Promise<boolean> {
    const banner = await this.bannerRepository.findById(communityId);
    return !!banner;
  }

  async deleteBanner(
    communityId: string,
  ): Promise<Either<DomainErrors, boolean>> {
    const deleted = await this.bannerRepository.remove(communityId);
    if (!deleted) return left(NotFoundError.create('Banner', communityId));

    const updateResult = await this.communitiesService.updateBannerUrl(
      communityId,
      '',
    );
    if (updateResult.isLeft()) return left(updateResult.value);

    return right(true);
  }

  async updateBanner(
    communityId: string,
    imageBuffer: Buffer,
  ): Promise<Either<DomainErrors, CommunityBanner>> {
    const existingBanner = await this.bannerRepository.findById(communityId);
    if (!existingBanner)
      return left(NotFoundError.create('Banner', communityId));

    if (!Buffer.isBuffer(imageBuffer)) {
      return left(ValidationError.create('Invalid image buffer format'));
    }
    if (imageBuffer.length >= this.MAX_SIZE_BYTES) {
      return left(
        ValidationError.create(
          `Image size exceeds maximum allowed size of ${this.MAX_SIZE_MB}MB`,
        ),
      );
    }

    existingBanner.setImageBuffer(imageBuffer);
    await this.bannerRepository.save(existingBanner);

    return right(existingBanner);
  }

  async getAllBanners(): Promise<CommunityBanner[]> {
    return this.bannerRepository.getAll();
  }
}
