import { Controller, Post, Body, Get, Param, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiResponse } from '@nestjs/swagger';
import { MembersService } from '../../application/services/members.service';
import { CreateUserDto } from '../dto/create-community.dto';
import { NotFoundError } from '../../domain/errors/domain-errors';

import { BadRequestException, NotFoundException } from '@nestjs/common';

@ApiTags('communities')
@Controller('communities')
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  // ==========================================
  // ADMINS
  // ==========================================

  @Post(':id/admins')
  @ApiOperation({ summary: 'Add Administrator' })
  @ApiParam({ name: 'id', description: 'Community ID' })
  @ApiResponse({ status: 201, description: 'Admin added successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request. Validations failed.' })
  @ApiResponse({ status: 404, description: 'Community not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  async addAdmin(@Param('id') id: string, @Body() userDto: CreateUserDto) {
    const result = await this.membersService.addAdmin(id, userDto);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return {
      message: 'Admin added successfully',
      admin: userDto,
      communityId: id,
    };
  }

  @Delete(':id/admins/:adminId')
  @ApiOperation({ summary: 'Remove Administrator' })
  @ApiResponse({ status: 200, description: 'Admin removed successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request. Validations failed.' })
  @ApiResponse({ status: 404, description: 'Community or admin not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  async removeAdmin(
    @Param('id') id: string,
    @Param('adminId') adminId: string,
  ) {
    const result = await this.membersService.removeAdmin(id, adminId);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return {
      message: 'Admin removed successfully',
      removedAdminId: adminId,
      communityId: id,
    };
  }

  // ==========================================
  // MEMBERS
  // ==========================================

  @Post(':id/members')
  @ApiOperation({ summary: 'Add a member to the community' })
  @ApiResponse({ status: 201, description: 'Member added successfully.' })
  @ApiResponse({ status: 400, description: 'Bad Request. Validations failed.' })
  @ApiResponse({ status: 404, description: 'Community not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  async addMember(@Param('id') id: string, @Body() userDto: CreateUserDto) {
    const result = await this.membersService.addMember(id, userDto);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Delete(':id/members/:memberId')
  @ApiOperation({ summary: 'Remove a member from the community' })
  @ApiResponse({ status: 200, description: 'Member removed successfully.' })
  @ApiResponse({ status: 404, description: 'Community or member not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  async removeMember(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
  ) {
    const result = await this.membersService.removeMember(id, memberId);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  @Get(':id/members')
  @ApiOperation({ summary: 'Get all members of a community' })
  @ApiResponse({ status: 200, description: 'Members retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Community not found.' })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  async getMembers(@Param('id') id: string) {
    const result = await this.membersService.getMembers(id);
    if (result.isLeft()) {
      if (result.value instanceof NotFoundError) {
        throw new NotFoundException(result.value.errorMessage);
      }
      throw new BadRequestException(result.value.errorMessage);
    }
    return result.value;
  }

  // ==========================================
  // SYSTEM
  // ==========================================

  @Delete('system/users/:userId')
  @ApiOperation({ summary: 'System: Delete User Globally' })
  @ApiResponse({
    status: 200,
    description: 'User deleted globally successfully.',
  })
  @ApiResponse({ status: 500, description: 'Internal server error.' })
  async handleUserDeletion(@Param('userId') userId: string): Promise<void> {
    await this.membersService.handleUserDeleted(userId);
  }
}
