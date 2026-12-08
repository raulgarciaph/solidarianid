import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Response, Request } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiNotFoundResponse,
} from '@nestjs/swagger';
import { UserService } from '../../application/services/user.service';
import { CreateUserDto } from '../dtos/CreateUserDto';
import { SimpleUserDto } from '../dtos/SimpleUserDto';
import { UpdateUserDto } from '../dtos/UpdateUserDto';
import { UserDto } from '../dtos/UserDto';
import { User } from '../../domain/user';
import { PasswordService } from '../../application/services/password.service';
import { UserIconService } from '../../application/services/userIcon.service';
import { Password } from '../../domain/password';
import { ConflictError } from '@app/shared';
import { PaginationDTO } from '../dtos/paginationDTO';

@ApiTags('users')
@Controller('users')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly passwordService: PasswordService,
    private readonly userIconService: UserIconService,
  ) {}

  @Get('stats')
  @ApiOperation({
    summary: 'Get user statistics for dashboard',
    description:
      'Returns total users, registrations this month, and monthly registration history.',
  })
  @ApiOkResponse({
    description: 'User statistics retrieved successfully.',
  })
  async getStats(@Res() response: Response) {
    const stats = await this.userService.getStats();
    return response.status(200).json(stats);
  }

  private mapToDto(user: User): UserDto {
    return {
      id: user.id.value,
      name: user.name,
      surname: user.surname,
      surname2: user.surname2,
      email: user.email,
      username: user.username,
      birthdate: user.birthdate.toISOString(),
      userIconUrl: user.userIconUrl,
    };
  }

  private mapToSimpleDto(user: User, location: string): SimpleUserDto {
    return {
      id: user.id.value,
      username: user.username,
      email: user.email,
      location,
    };
  }

  @Post()
  @ApiOperation({
    summary: 'Create a new user',
    description:
      'Creates a new user with the provided information. Username and email must be unique.',
  })
  @ApiBody({ type: CreateUserDto })
  @ApiCreatedResponse({
    description: 'The user has been successfully created.',
    type: UserDto,
    headers: {
      Location: {
        description: 'URI of the created resource',
        schema: { type: 'string' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - Invalid data provided.',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflict - Username or email already exists.',
  })
  async create(
    @Req() request: Request,
    @Res() response: Response,
    @Body() createUserDto: CreateUserDto,
  ) {
    const { name, surname, email, birthdate, username, surname2, password } =
      createUserDto;

    let user: User | null = null;
    let createdpass: Password | null = null;

    try {
      const userResponse = await this.userService.create(
        name,
        surname,
        email,
        new Date(birthdate),
        username,
        surname2,
      );
      if (userResponse.isLeft()) {
        if (userResponse.value instanceof ConflictError) {
          throw new ConflictException(userResponse.value.errorMessage);
        }
        throw new BadRequestException(userResponse.value.errorMessage);
      }
      user = userResponse.value;
      if (password) {
        const passResponse = await this.passwordService.createPassword(
          email,
          password,
        );
        if (passResponse.isLeft()) {
          await this.userService.remove(user.id.value);
          throw new BadRequestException(passResponse.value.errorMessage);
        }
        createdpass = passResponse.value;
      } else {
        throw new BadRequestException('Password is required');
      }

      const userDto = this.mapToDto(user);

      const location = `${request.protocol}://${request.get('host')}${
        request.originalUrl
      }/${userDto.id}`;
      response.setHeader('Location', location);

      return response.status(201).location(location).json(userDto);
    } catch (error) {
      // If user was created but password creation failed, rollback by deleting the user
      if (user) {
        await this.userService.remove(user.id.value);
      }
      if (createdpass) {
        await this.passwordService.removePassword(email);
      }
      throw error;
    }
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Update an existing user',
    description:
      'Updates all fields of an existing user identified by ID. It should have the password used in creating the user.',
  })
  @ApiParam({
    name: 'id',
    description: 'The unique identifier of the user',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiBody({ type: UpdateUserDto })
  @ApiOkResponse({
    description: 'The user has been successfully updated.',
    type: UserDto,
    headers: {
      Location: {
        description: 'URI of the updated resource',
        schema: { type: 'string' },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Not found - user not found.',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid password.',
  })
  async update(
    @Param('id') id: string,
    @Req() request: Request,
    @Res() response: Response,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    const { name, surname, birthdate, username, surname2, password } =
      updateUserDto;

    const oldUser = await this.userService.findById(id);
    if (!oldUser) {
      throw new NotFoundException('User not found');
    }

    if (await this.passwordService.validatePassword(oldUser.email, password!)) {
      const user = await this.userService.update(
        id,
        name,
        surname,
        new Date(birthdate),
        username,
        surname2,
      );

      if (user.isLeft()) {
        throw new NotFoundException(user.value.errorMessage);
      }

      const userDto = this.mapToDto(user.value);

      const location = `${request.protocol}://${request.get('host')}${
        request.originalUrl
      }/${userDto.id}`;
      response.setHeader('Location', location);

      return response.status(200).location(location).json(userDto);
    }
    throw new UnauthorizedException('Invalid password');
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a user',
    description: 'Permanently deletes a user identified by ID.',
  })
  @ApiParam({
    name: 'id',
    description: 'The unique identifier of the user to delete',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 204,
    description: 'The user has been successfully deleted.',
  })
  @ApiNotFoundResponse({ description: 'User not found.' })
  @ApiResponse({
    status: 400,
    description: 'Bad request - User could not be deleted.',
  })
  async remove(
    @Param('id') id: string,
    @Req() request: Request,
    @Res() response: Response,
  ) {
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
    return response.status(204).send();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get user by ID',
    description: 'Retrieves a user by their unique identifier.',
  })
  @ApiParam({
    name: 'id',
    description: 'The unique identifier of the user',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiOkResponse({
    description: 'The user record.',
    type: UserDto,
  })
  @ApiNotFoundResponse({ description: 'User not found.' })
  async findById(
    @Param('id') id: string,
    @Req() request: Request,
    @Res() response: Response,
  ) {
    const user = await this.userService.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const userDto = this.mapToDto(user);

    return response.status(200).json(userDto);
  }

  @Get('username/:username')
  @ApiOperation({
    summary: 'Get user by username',
    description: 'Retrieves a user by their unique username.',
  })
  @ApiParam({
    name: 'username',
    description: 'The unique username of the user',
    example: 'johndoe',
  })
  @ApiOkResponse({
    description: 'The user record.',
    type: UserDto,
  })
  @ApiNotFoundResponse({ description: 'User not found.' })
  async findByUsername(
    @Param('username') username: string,
    @Req() request: Request,
    @Res() response: Response,
  ) {
    const user = await this.userService.findByUsername(username);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const userDto = this.mapToDto(user);

    return response.status(200).json(userDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all users',
    description: 'Retrieves all users in the system.',
  })
  @ApiOkResponse({
    description: 'List of all users.',
    type: [SimpleUserDto],
  })
  async getAll(
    @Query() paginationDTO: PaginationDTO,
    @Req() request: Request,
    @Res() response: Response,
  ) {
    const users = await this.userService.getAll(paginationDTO);

    const baseUrl = `${request.protocol}://${request.get('host')}`;

    const userDtos = users.map((user) => {
      const location = `${baseUrl}/users/${user.id.value}`;
      return this.mapToSimpleDto(user, location);
    });

    return response.status(200).json(userDtos);
  }
}
