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
  NotFoundException,
  Res,
  Req,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiBadRequestResponse,
  ApiConsumes,
  ApiProduces,
} from '@nestjs/swagger';
import { UserIconService } from '../../application/services/userIcon.service';
import { UserService } from '../../application/services/user.service';
import { UserIconResponseDto } from '../dtos/UserIconDto';
import { PaginationDTO } from '../dtos/paginationDTO';

type UploadedIconFile = {
  buffer: Buffer;
  originalname?: string;
  mimetype?: string;
  size?: number;
};

function mapToDto(userId: string, location: string): UserIconResponseDto {
  return {
    id: userId,
    location,
  };
}
@ApiTags('user-icons')
@Controller('users/:userId/icon')
export class UserIconController {
  constructor(
    private readonly userIconService: UserIconService,
    private readonly userService: UserService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload user profile icon',
    description:
      'Uploads a new profile icon for the specified user. Image must be under 2MB.',
  })
  @ApiParam({
    name: 'userId',
    description: 'The unique identifier of the user',
    example: '507f1f77bcf86cd799439011',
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
  @ApiCreatedResponse({
    description: 'The icon has been successfully uploaded.',
    type: UserIconResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid image data or size exceeds 2MB limit.',
  })
  @ApiNotFoundResponse({
    description: 'User not found.',
  })
  async uploadIcon(
    @Param('userId') userId: string,
    @Req() request: Request,
    @Res() response: Response,
    @UploadedFile() file: UploadedIconFile,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const buffer = file.buffer;
    if (!buffer || buffer.length === 0) {
      throw new BadRequestException('Uploaded file is empty');
    }

    // Check if user exists
    const user = await this.userService.findById(userId);
    if (!user) {
      throw new NotFoundException(`User not found with id ${userId}`);
    }

    // Pass raw buffer directly
    const iconResult = await this.userIconService.uploadIcon(userId, buffer);

    if (iconResult.isLeft()) {
      throw new BadRequestException(iconResult.value.errorMessage);
    }
    const icon = iconResult.value;

    const location = `${request.protocol}://${request.get('host')}${
      request.originalUrl
    }`;

    // Set users icon URL
    const result = await this.userService.update(
      userId,
      user.name,
      user.surname,
      user.birthdate,
      user.username,
      user.surname2,
      location,
    );

    if (result.isLeft()) {
      throw new NotFoundException(result.value.errorMessage);
    }

    return response
      .status(201)
      .location(location)
      .json(mapToDto(icon.id.value, location));
  }

  @Get()
  @ApiProduces('image/png', 'image/jpeg', 'image/gif', 'image/webp')
  @ApiOperation({
    summary: 'Get user profile icon',
    description:
      'Retrieves the profile icon for the specified user as an image file.',
  })
  @ApiParam({
    name: 'userId',
    description: 'The unique identifier of the user',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiOkResponse({
    description: 'The user icon image file.',
    content: {
      'image/png': {
        schema: {
          type: 'string',
          format: 'binary',
        },
      },
      'image/jpeg': {
        schema: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Icon not found for the specified user.',
  })
  async getIcon(@Param('userId') userId: string, @Res() res: Response) {
    const icon = await this.userIconService.getIconByUserId(userId);

    if (!icon) {
      throw new NotFoundException(`Icon not found for user ${userId}`);
    }

    if (!icon.imageBuffer) {
      throw new BadRequestException('No image data found for this user');
    }

    // Use the buffer directly
    const { imageBuffer } = icon;

    // Set appropriate content type (default to png if unknown)
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Length', imageBuffer.length);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="user-${userId}-icon.png"`,
    );

    res.send(imageBuffer);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete user profile icon',
    description: 'Deletes the profile icon for the specified user.',
  })
  @ApiParam({
    name: 'userId',
    description: 'The unique identifier of the user',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 204,
    description: 'The icon has been successfully deleted.',
  })
  @ApiNotFoundResponse({
    description: 'Icon not found for the specified user.',
  })
  async deleteIcon(
    @Param('userId') userId: string,
    @Req() request: Request,
    @Res() response: Response,
  ) {
    const user = await this.userService.findById(userId);

    if (!user) {
      throw new NotFoundException(`User not found with id ${userId}`);
    }

    // Remove icon URL from user

    await this.userService.update(
      userId,
      user.name,
      user.surname,
      user.birthdate,
      user.username,
      user.surname2,
      '',
    );

    const success = await this.userIconService.deleteIcon(userId);
    if (!success) {
      throw new NotFoundException(`Icon not found for user ${userId}`);
    }
    return response.status(204).send();
  }
}

@ApiTags('user-icons')
@Controller('icons')
export class UserIconAdminController {
  constructor(private readonly userIconService: UserIconService) {}

  @Get()
  @ApiOperation({
    summary: 'Get all user icons (Admin)',
    description: 'Retrieves all user profile icons. This is an admin endpoint.',
  })
  @ApiOkResponse({
    description: 'List of all user icons.',
    type: [UserIconResponseDto],
  })
  async getAllIcons(
    @Query() paginationDTO: PaginationDTO,
    @Req() request: Request,
    @Res() response: Response,
  ) {
    const icons = await this.userIconService.getAllIcons(paginationDTO);

    const baseUrl = `${request.protocol}://${request.get('host')}`;

    const iconDtos = icons.map((icon) => {
      const location = `${baseUrl}/users/${icon}/icon`;
      return mapToDto(icon.toString(), location);
    });
    return response.status(200).json(iconDtos);
  }
}
