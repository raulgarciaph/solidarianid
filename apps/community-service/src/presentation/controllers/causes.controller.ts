import { Controller, Post, Body, Get, Param, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { CausesService } from '../../application/services/causes.service';
import {
  CreateCauseDto,
  CreateActionDto,
  CreateUserDto,
} from '../dto/create-community.dto';

import { NotFoundError } from '../../domain/errors/domain-errors';

import { BadRequestException, NotFoundException } from '@nestjs/common';

// ==========================================
// CAUSES CONTROLLER
// ==========================================
@ApiTags('causes')
@Controller('communities/:id/causes')
export class CausesController {
  constructor(private readonly causesService: CausesService) {}

  @Post()
  @ApiOperation({ summary: 'Add a cause to the community' })
  @ApiResponse({ status: 201, description: 'Cause added successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request. Validations failed.' })
  @ApiResponse({ status: 404, description: 'Community not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  async addCause(@Param('id') id: string, @Body() causeDto: CreateCauseDto) {
    const result = await this.causesService.addCause(id, causeDto);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Delete(':causeId')
  @ApiOperation({ summary: 'Remove a cause from the community' })
  @ApiResponse({ status: 200, description: 'Cause removed successfully.' })
  @ApiResponse({ status: 404, description: 'Community or cause not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  @ApiParam({ name: 'causeId' })
  async removeCause(
    @Param('id') id: string,
    @Param('causeId') causeId: string,
  ) {
    const result = await this.causesService.removeCause(id, causeId);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Get()
  @ApiOperation({ summary: 'Get all causes of a community' })
  @ApiResponse({ status: 200, description: 'Causes retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Community not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  async getCauses(@Param('id') id: string) {
    const result = await this.causesService.getCauses(id);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Get(':causeId')
  @ApiOperation({ summary: 'Get a specific cause' })
  @ApiResponse({ status: 200, description: 'Cause retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Community or cause not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  @ApiParam({ name: 'causeId' })
  async getCause(@Param('id') id: string, @Param('causeId') causeId: string) {
    const result = await this.causesService.getCause(id, causeId);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Get(':causeId/contributors')
  @ApiOperation({ summary: 'Get all contributors of a cause' })
  @ApiResponse({
    status: 200,
    description: 'Contributors retrieved successfully.',
  })
  @ApiResponse({ status: 404, description: 'Community or cause not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  @ApiParam({ name: 'causeId' })
  async getContributors(
    @Param('id') id: string,
    @Param('causeId') causeId: string,
  ) {
    const result = await this.causesService.getContributors(id, causeId);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }
}

// ==========================================
// ACTIONS CONTROLLER
// ==========================================
@ApiTags('actions')
@Controller('communities/:id/causes/:causeId/actions')
export class ActionsController {
  constructor(private readonly causesService: CausesService) {}

  @Post()
  @ApiOperation({ summary: 'Add an action to a specific cause' })
  @ApiResponse({ status: 201, description: 'Action added successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request. Validations failed.' })
  @ApiResponse({ status: 404, description: 'Community or cause not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  @ApiParam({ name: 'causeId' })
  async addAction(
    @Param('id') id: string,
    @Param('causeId') causeId: string,
    @Body() actionDto: CreateActionDto,
  ) {
    const result = await this.causesService.addAction(id, causeId, actionDto);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Delete(':actionId')
  @ApiOperation({ summary: 'Remove an action' })
  @ApiResponse({ status: 200, description: 'Action removed successfully.' })
  @ApiResponse({
    status: 404,
    description: 'Community, cause or action not found.',
  })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  @ApiParam({ name: 'causeId' })
  @ApiParam({ name: 'actionId' })
  async removeAction(
    @Param('id') id: string,
    @Param('causeId') causeId: string,
    @Param('actionId') actionId: string,
  ) {
    const result = await this.causesService.removeAction(id, causeId, actionId);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Get()
  @ApiOperation({ summary: 'Get all actions of a cause' })
  @ApiResponse({ status: 200, description: 'Actions retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Community or cause not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  @ApiParam({ name: 'causeId' })
  async getActions(@Param('id') id: string, @Param('causeId') causeId: string) {
    const result = await this.causesService.getActions(id, causeId);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Get(':actionId')
  @ApiOperation({ summary: 'Get a specific action' })
  @ApiResponse({ status: 200, description: 'Action retrieved successfully.' })
  @ApiResponse({
    status: 404,
    description: 'Community, cause or action not found.',
  })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  @ApiParam({ name: 'causeId' })
  @ApiParam({ name: 'actionId' })
  async getAction(
    @Param('id') id: string,
    @Param('causeId') causeId: string,
    @Param('actionId') actionId: string,
  ) {
    const result = await this.causesService.getAction(id, causeId, actionId);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Post(':actionId/participants')
  @ApiOperation({ summary: 'Add a participant to a specific action' })
  @ApiResponse({ status: 201, description: 'Participant added successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request. Validations failed.' })
  @ApiResponse({
    status: 404,
    description: 'Community, cause or action not found.',
  })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  @ApiParam({ name: 'causeId' })
  @ApiParam({ name: 'actionId' })
  async addParticipant(
    @Param('id') id: string,
    @Param('causeId') causeId: string,
    @Param('actionId') actionId: string,
    @Body() userDto: CreateUserDto,
  ) {
    const result = await this.causesService.addParticipant(
      id,
      causeId,
      actionId,
      userDto,
    );
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Delete(':actionId/participants/:userId')
  @ApiOperation({ summary: 'Remove a participant from a specific action' })
  @ApiResponse({
    status: 200,
    description: 'Participant removed successfully.',
  })
  @ApiResponse({
    status: 404,
    description: 'Community, cause, action or participant not found.',
  })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  @ApiParam({ name: 'causeId' })
  @ApiParam({ name: 'actionId' })
  @ApiParam({ name: 'userId' })
  async removeParticipant(
    @Param('id') id: string,
    @Param('causeId') causeId: string,
    @Param('actionId') actionId: string,
    @Param('userId') userId: string,
  ) {
    const result = await this.causesService.removeParticipant(
      id,
      causeId,
      actionId,
      userId,
    );
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Get(':actionId/participants')
  @ApiOperation({ summary: 'Get all participants of an action' })
  @ApiResponse({
    status: 200,
    description: 'Participants retrieved successfully.',
  })
  @ApiResponse({
    status: 404,
    description: 'Community, cause or action not found.',
  })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  @ApiParam({ name: 'id' })
  @ApiParam({ name: 'causeId' })
  @ApiParam({ name: 'actionId' })
  async getParticipants(
    @Param('id') id: string,
    @Param('causeId') causeId: string,
    @Param('actionId') actionId: string,
  ) {
    const result = await this.causesService.getParticipants(
      id,
      causeId,
      actionId,
    );
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }
}
