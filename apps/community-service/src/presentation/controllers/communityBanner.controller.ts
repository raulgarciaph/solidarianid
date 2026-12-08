import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { File as MulterFile } from 'multer';
import type { Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiBody,
  ApiConsumes,
  ApiResponse,
  ApiProduces,
} from '@nestjs/swagger';
import { CommunityBannerService } from '../../application/services/communityBanner.service';
import { CommunityBannerResponseDto } from '../dto/banner-comunity.dto';

import { CommunityBanner } from '../../domain/entities/banner.model';

import { NotFoundException } from '@nestjs/common';

import { NotFoundError } from '../../domain/errors/domain-errors';

@ApiTags('community-banners')
@Controller('communities/:communityId/banner')
export class CommunityBannerController {
  constructor(private readonly bannerService: CommunityBannerService) {}

  private mapToDto(banner: CommunityBanner): CommunityBannerResponseDto {
    return {
      id: banner.id.value,
      communityId: banner.communityId,
      imageBuffer: banner.imageBuffer
        ? banner.imageBuffer.toString('base64')
        : undefined,
    };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload community banner',
    description:
      'Uploads a new banner for the specified community. Image must be under 4MB.',
  })
  @ApiParam({
    name: 'communityId',
    description: 'The unique identifier of the community',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Image file (PNG, JPEG, GIF, WebP)',
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Banner uploaded successfully.' })
  @ApiResponse({
    status: 400,
    description: 'Bad Request. No file uploaded or invalid format.',
  })
  @ApiResponse({ status: 404, description: 'Community not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'communityId' })
  async uploadBanner(
    @Param('communityId') communityId: string,
    @UploadedFile() file: MulterFile,
  ): Promise<CommunityBannerResponseDto> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    const result = await this.bannerService.uploadBanner(
      communityId,
      Buffer.from(file.buffer),
    );
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return this.mapToDto(result.value);
  }

  @Get()
  @ApiProduces('image/png', 'image/jpeg', 'image/gif', 'image/webp')
  @ApiOperation({
    summary: 'Get community banner image',
    description:
      'Retrieves the banner for the specified community as an image file.',
  })
  @ApiParam({ name: 'communityId' })
  @ApiResponse({ status: 200, description: 'The community banner image file.' })
  @ApiResponse({
    status: 400,
    description: 'No image data found for this community.',
  })
  @ApiResponse({ status: 404, description: 'Banner not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'communityId' })
  async getBanner(
    @Param('communityId') communityId: string,
    @Res() res: Response,
  ): Promise<void> {
    const result = await this.bannerService.getBannerByCommunityId(communityId);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }

    const banner = result.value;
    if (!banner.imageBuffer) {
      throw new BadRequestException('No image data found for this community');
    }

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Length', banner.imageBuffer.length);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="community-${communityId}-banner.png"`,
    );
    res.send(banner.imageBuffer);
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete community banner' })
  @ApiResponse({ status: 200, description: 'Banner deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Banner not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'communityId' })
  async deleteBanner(
    @Param('communityId') communityId: string,
  ): Promise<{ success: boolean }> {
    const result = await this.bannerService.deleteBanner(communityId);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return { success: result.value };
  }
}
