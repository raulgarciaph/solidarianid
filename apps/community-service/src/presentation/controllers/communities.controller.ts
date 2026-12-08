import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Delete,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { CommunityFeatureService } from '../../application/services/community-feature.service';
import {
  CreateCommunityDto,
  UpdateCommunityDto,
} from '../dto/create-community.dto';

import { BadRequestException, NotFoundException } from '@nestjs/common';

import { NotFoundError } from '../../domain/errors/domain-errors';

@ApiTags('communities')
@Controller('communities')
export class CommunitiesController {
  constructor(
    private readonly communityFeatureService: CommunityFeatureService,
  ) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get community statistics for dashboard' })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved successfully.',
  })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  async getStats() {
    return this.communityFeatureService.getStats();
  }

  @Post()
  @ApiOperation({ summary: 'Create a new community' })
  @ApiResponse({ status: 201, description: 'Community created successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request. Validations failed.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  async create(@Body() createDto: CreateCommunityDto) {
    const result = await this.communityFeatureService.create(createDto);
    if (result.isLeft()) {
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Get()
  @ApiOperation({ summary: 'List all communities' })
  @ApiResponse({
    status: 200,
    description: 'Communities retrieved successfully.',
  })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  async findAll(@Query('page') page?: number, @Query('limit') limit?: number) {
    const result = await this.communityFeatureService.findAll(
      page || limit ? { page: Number(page), limit: Number(limit) } : undefined,
    );
    return {
      data: result.data.map((community) => ({
        id: community.id.value,
        name: community.name,
        description: community.description,
      })),
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  @Get('user/:userId/history')
  @ApiOperation({ summary: 'Get user graph history' })
  @ApiResponse({
    status: 200,
    description: 'User history retrieved successfully.',
  })
  @ApiResponse({ status: 404, description: 'User not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'userId' })
  async getUserHistory(@Param('userId') userId: string) {
    return this.communityFeatureService.getUserHistory(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a community by id' })
  @ApiResponse({
    status: 200,
    description: 'Community retrieved successfully.',
  })
  @ApiResponse({ status: 404, description: 'Community not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  async findOne(@Param('id') id: string) {
    const communityOrError = await this.communityFeatureService.findOne(id);
    if (communityOrError.isLeft()) {
      if (communityOrError.value instanceof NotFoundError) {
        throw new NotFoundException(communityOrError.value.errorMessage);
      }
      throw new BadRequestException(communityOrError.value.errorMessage);
    }
    return communityOrError.value;
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update community data' })
  @ApiResponse({ status: 200, description: 'Community updated successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request. Validations failed.' })
  @ApiResponse({ status: 404, description: 'Community not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  async update(@Param('id') id: string, @Body() updateDto: UpdateCommunityDto) {
    const result = await this.communityFeatureService.update(id, updateDto);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a community permanently' })
  @ApiResponse({ status: 200, description: 'Community deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Community not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  async delete(@Param('id') id: string) {
    const result = await this.communityFeatureService.delete(id);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Get(':id/is-admin/:userId')
  @ApiOperation({ summary: 'Check if user is admin' })
  @ApiResponse({
    status: 200,
    description: 'Admin check retrieved successfully.',
  })
  @ApiResponse({ status: 404, description: 'Community not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  @ApiParam({ name: 'userId' })
  async checkIsAdmin(
    @Param('id') communityId: string,
    @Param('userId') userId: string,
  ): Promise<{ isAdmin: boolean }> {
    const value = await this.communityFeatureService.checkIsAdmin(
      communityId,
      userId,
    );
    return { isAdmin: value };
  }
}
