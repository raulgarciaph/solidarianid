import {
  Controller,
  Get,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  HttpException,
  Logger,
  Patch,
  ParseUUIDPipe,
  Param,
  NotFoundException,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AdminsService } from '../application/services/admins.service';
import { CreateAdminDto } from '../application/dto/create-admin.dto';
import { LoginAdminDto } from '../application/dto/login-admin.dto';
import {
  CurrentAdmin,
  type AdminAuthData,
} from '../infrastructure/decorators/current-admin.decorator';
import { JwtAuthGuard } from '../infrastructure/auth/guards/jwt-auth.guard';
import { AdminResponseDto } from '../application/dto/admin.response.dto';
import { LoginResponseDto } from '../application/dto/login-response.dto';
import { UpdateAdminDto } from '../application/dto/update-admin.dto';
import {
  ConflictError,
  NotAuthorizedError,
  NotFoundError,
  DomainError,
} from '@app/shared';

@ApiTags('Admins & Auth')
@Controller('admins')
export class AdminsController {
  private readonly logger = new Logger(AdminsController.name);

  constructor(private readonly adminsService: AdminsService) {}

  /**
   *
   * Helper privado para mapear los errores de Dominio a excepciones HTTP.
   */
  private handleDomainError(error: DomainError): never {
    if (error instanceof NotFoundError) {
      throw new NotFoundException(error.errorMessage);
    }
    if (error instanceof NotAuthorizedError) {
      throw new UnauthorizedException(error.errorMessage);
    }
    if (error instanceof ConflictError) {
      throw new ConflictException(error.errorMessage);
    }
    // Cualquier otro error de validación
    throw new BadRequestException(error?.errorMessage || 'Error de validación');
  }

  @Post('seed')
  @ApiOperation({
    summary: 'Crear primer administrador (solo si no existe ninguno)',
  })
  @ApiCreatedResponse({
    description: 'El administrador inicial ha sido creado exitosamente',
    type: AdminResponseDto,
  })
  async seed(@Body() createAdminDto: CreateAdminDto) {
    try {
      const admins = await this.adminsService.findAll();
      if (admins.length > 0) {
        throw new HttpException(
          'Ya existe al menos un administrador. Use el endpoint protegido para crear más.',
          HttpStatus.CONFLICT,
        );
      }

      const result = await this.adminsService.create(createAdminDto);
      if (result.isLeft()) {
        this.handleDomainError(result.value);
      }

      return AdminResponseDto.fromDomain(result.value);
    } catch (error) {
      this.logger.error('Error en seed:', error);
      if (error instanceof HttpException) {
        throw error;
      }

      const errorMessage =
        error instanceof Error ? error.message : 'Error desconocido';

      throw new HttpException(
        `Error al crear admin: ${errorMessage}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post()
  @ApiOperation({ summary: 'Registrar un nuevo administrador (público)' })
  @ApiCreatedResponse({
    description: 'El administrador ha sido creado exitosamente',
    type: AdminResponseDto,
  })
  async create(@Body() createAdminDto: CreateAdminDto) {
    const result = await this.adminsService.create(createAdminDto);

    if (result.isLeft()) {
      this.handleDomainError(result.value);
    }

    return AdminResponseDto.fromDomain(result.value);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar datos de un administrador' })
  @ApiParam({
    name: 'id',
    description: 'UUID del administrador a actualizar',
    format: 'uuid',
  })
  @ApiOkResponse({
    description: 'El administrador actualizado',
    type: AdminResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Administrador no encontrado' })
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateAdminDto: UpdateAdminDto,
  ) {
    const result = await this.adminsService.update(id, updateAdminDto);

    if (result.isLeft()) {
      this.handleDomainError(result.value);
    }

    return AdminResponseDto.fromDomain(result.value);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login de administrador' })
  @ApiOkResponse({
    description: 'Retorna el token y datos del usuario',
    type: LoginResponseDto,
  })
  @ApiUnauthorizedResponse({ description: 'Credenciales inválidas' })
  async login(@Body() loginAdminDto: LoginAdminDto) {
    // Validate user and password
    const userResult = await this.adminsService.validateAdmin(loginAdminDto);
    if (userResult.isLeft()) {
      this.handleDomainError(userResult.value);
    }

    const loginResult = await this.adminsService.login(userResult.value);

    return {
      access_token: loginResult.access_token,
      user: AdminResponseDto.fromDomain(loginResult.admin),
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener perfil del administrador logueado' })
  @ApiOkResponse({
    description: 'Datos del perfil',
    type: AdminResponseDto,
  })
  async getProfile(@CurrentAdmin() adminAuth: AdminAuthData) {
    const result = await this.adminsService.getProfile(adminAuth.id);

    if (result.isLeft()) {
      this.handleDomainError(result.value);
    }

    return AdminResponseDto.fromDomain(result.value);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar todos los administradores' })
  @ApiOkResponse({
    description: 'Lista de todos los administradores registrados',
    type: AdminResponseDto,
    isArray: true,
  })
  async findAll() {
    const admins = await this.adminsService.findAll();
    return admins.map((admin) => AdminResponseDto.fromDomain(admin));
  }
}
