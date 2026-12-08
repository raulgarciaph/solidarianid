import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { Admin } from '../../domain/aggregates/admin';
import type { AdminRepository } from '../../domain/repositories/admin.repository';
import type { PasswordHasher } from '../../domain/ports/password-hasher.interface';
import { CreateAdminDto } from '../dto/create-admin.dto';
import { LoginAdminDto } from '../dto/login-admin.dto';
import { Email } from '../../domain/value-objects/email.vo';
import { Password } from '../../domain/value-objects/password.vo';
import { Phone } from '../../domain/value-objects/phone.vo';
import { UpdateAdminDto } from '../dto/update-admin.dto';
import {
  ConflictError,
  NotAuthorizedError,
  NotFoundError,
  ValidationAdminError,
} from '@app/shared';
import { Either, left, right } from '@app/shared';

/**
 * Application service reponsible for managing administrator accounts.
 * Handles CRUD operations, authentication logic and token generation.
 */
@Injectable()
export class AdminsService {
  constructor(
    @Inject('AdminRepository')
    private readonly adminRepo: AdminRepository,
    @Inject('PasswordHasher')
    private readonly passwordHasher: PasswordHasher,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Creates a new administrator account.
   * Handles unique ID generation and password hashing before persistence.
   *
   * @param createAdminDto - The payload containing the new admin's details.
   * @returns The newly created Admin domain model.
   */
  async create(
    createAdminDto: CreateAdminDto,
  ): Promise<Either<ValidationAdminError | ConflictError, Admin>> {
    // Verifica conflicto con email
    const existingAdmin = await this.adminRepo.findByEmail(
      createAdminDto.email,
    );
    if (existingAdmin) {
      return left(
        ConflictError.create(
          `El email ${createAdminDto.email} ya está registrado`,
        ),
      );
    }

    // Validate Value Objects
    const emailResult = Email.create(createAdminDto.email);
    if (emailResult.isLeft())
      return left(ValidationAdminError.create(emailResult.value.errorMessage));

    const phoneResult = Phone.create(createAdminDto.phone);
    if (phoneResult.isLeft())
      return left(ValidationAdminError.create(phoneResult.value.errorMessage));

    const hashedPassword = await this.passwordHasher.hash(
      createAdminDto.password,
    );
    const passwordResult = Password.create(hashedPassword, true);
    if (passwordResult.isLeft())
      return left(
        ValidationAdminError.create(passwordResult.value.errorMessage),
      );

    // Create Entity
    const newAdmin = Admin.create({
      email: emailResult.value,
      password: passwordResult.value,
      fullName: createAdminDto.fullName,
      phone: phoneResult.value,
    });

    await this.adminRepo.save(newAdmin);

    return right(newAdmin);
  }

  async update(
    id: string,
    updateAdminDto: UpdateAdminDto,
  ): Promise<Either<NotFoundError | ValidationAdminError, Admin>> {
    const admin = await this.adminRepo.findById(id);

    if (!admin) {
      return left(NotFoundError.create('El administrador no existe'));
    }

    if (updateAdminDto.fullName) {
      admin.updateFullName(updateAdminDto.fullName);
    }
    if (updateAdminDto.email) {
      const emailResult = Email.create(updateAdminDto.email);
      if (emailResult.isLeft())
        return left(
          ValidationAdminError.create(emailResult.value.errorMessage),
        );
      admin.updateEmail(emailResult.value);
    }

    if (updateAdminDto.phone) {
      const phoneResult = Phone.create(updateAdminDto.phone);
      if (phoneResult.isLeft())
        return left(
          ValidationAdminError.create(phoneResult.value.errorMessage),
        );
      admin.updatePhone(phoneResult.value);
    }

    if (updateAdminDto.password) {
      const hashedPassword = await this.passwordHasher.hash(
        updateAdminDto.password,
      );
      const passwordResult = Password.create(hashedPassword, true);
      if (passwordResult.isLeft())
        return left(
          ValidationAdminError.create(passwordResult.value.errorMessage),
        );
      admin.updatePassword(passwordResult.value);
    }

    await this.adminRepo.save(admin);
    return right(admin);
  }

  /**
   * Retrieves a list of all registered administrators.
   *
   * @returns An array of Admin domain models.
   */
  async findAll() {
    return this.adminRepo.findAll();
  }

  /**
   * Validates administrator credentials (email and password).
   * Used during the login process to verify identity
   *
   * @param loginDto - The credentials provided by the user.
   * @returns The admin model if credentials are valid.
   * @throws UnauthorizedException if the email does not exist or the password is incorrect.
   */
  async validateAdmin(
    loginDto: LoginAdminDto,
  ): Promise<Either<NotAuthorizedError, Admin>> {
    const admin = await this.adminRepo.findByEmail(loginDto.email);

    if (!admin) {
      return left(NotAuthorizedError.create('Credenciales inválidas'));
    }

    const isPasswordValid = await this.passwordHasher.compare(
      loginDto.password,
      admin.password,
    );

    if (!isPasswordValid) {
      return left(NotAuthorizedError.create('Credenciales inválidas'));
    }

    return right(admin);
  }

  /**
   * Generates an acess token (JWT) for an authenticated administrator.
   * Also updates the last connection timestamp in the repository.
   *
   * @param admin - The authenticated Admin domain model.
   * @returns An object containing the admin details and the signed JWT access token.
   */
  async login(admin: Admin) {
    const payload = {
      sub: admin.id.toString(),
      email: admin.email,
      roles: ['ADMIN'],
    };
    // Update last connection when admins login
    admin.updateLastConnection();

    await this.adminRepo.save(admin);

    return {
      admin,
      access_token: await this.jwtService.signAsync(payload),
    };
  }

  /**
   * Retrieves the profile of a specific administrator by their unique identifier.
   *
   * @param userId - The UUID of the administrator.
   * @returns The Admin domain model.
   * @throws NotFoundException if the administrator is not found.
   */
  async getProfile(userId: string): Promise<Either<NotFoundError, Admin>> {
    const admin = await this.adminRepo.findById(userId);
    if (!admin) {
      return left(NotFoundError.create('El usuario no existe'));
    }
    return right(admin);
  }
}
