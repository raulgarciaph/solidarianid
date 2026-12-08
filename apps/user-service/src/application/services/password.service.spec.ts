import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PasswordService } from './password.service';
import { PasswordEntity } from '../../infrastructure/entities/password.entity';
import { Password } from '../../domain/password';

describe('Password service', () => {
  let passwordService: PasswordService;

  const passwordRepositoryMock = {
    save: jest.fn(),
    findOneBy: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PasswordService,
        {
          provide: getRepositoryToken(PasswordEntity),
          useValue: passwordRepositoryMock,
        },
      ],
    }).compile();

    passwordService = module.get<PasswordService>(PasswordService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createPassword', () => {
    const validPasswordData = {
      email: 'test@example.com',
      plainText: 'Password123!',
      userId: '550e8400-e29b-41d4-a716-446655440000',
    };

    it('should create a password successfully', async () => {
      const mockPasswordDomain = {
        props: {
          email: validPasswordData.email,
          hash: 'hashedpassword',
          salt: 'salt123',
        },
        hash: 'hashedpassword',
        salt: 'salt123',
        setPassword: jest.fn().mockResolvedValue({
          isRight: () => true,
          isLeft: () => false,
          value: true,
        }),
      } as unknown as Password;

      jest.spyOn(Password, 'create').mockReturnValue({
        isLeft: () => false,
        value: mockPasswordDomain,
      } as any);

      const mockPasswordEntity = new PasswordEntity(
        validPasswordData.email,
        'hashedpassword',
        'salt123',
      );
      passwordRepositoryMock.save.mockResolvedValue(mockPasswordEntity);

      const result = await passwordService.createPassword(
        validPasswordData.email,
        validPasswordData.plainText,
      );

      expect(result.isRight()).toBe(true);
      if (result.isRight()) {
        expect(result.value).toBe(mockPasswordDomain);
      }
      expect(Password.create).toHaveBeenCalledWith(validPasswordData.email);
      expect(mockPasswordDomain.setPassword).toHaveBeenCalledWith(
        validPasswordData.plainText,
      );
      expect(passwordRepositoryMock.save).toHaveBeenCalled();
    });

    it('should return Left when Password.create fails', async () => {
      const errorMessage = 'Email format is invalid: invalidemail';
      jest.spyOn(Password, 'create').mockReturnValue({
        isLeft: () => true,
        value: { errorMessage },
      } as any);

      const result = await passwordService.createPassword(
        'invalidemail',
        validPasswordData.plainText,
      );
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toBe(errorMessage);
      }

      expect(passwordRepositoryMock.save).not.toHaveBeenCalled();
    });

    it('should return Left when setPassword fails', async () => {
      const mockPasswordDomain = {
        props: {
          email: validPasswordData.email,
        },
        setPassword: jest.fn().mockResolvedValue({
          isRight: () => false,
          isLeft: () => true,
          value: { errorMessage: 'Failed to set password' },
        }),
      } as unknown as Password;

      jest.spyOn(Password, 'create').mockReturnValue({
        isLeft: () => false,
        value: mockPasswordDomain,
      } as any);

      const result = await passwordService.createPassword(
        validPasswordData.email,
        validPasswordData.plainText,
      );
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toBe('Failed to set password');
      }

      expect(passwordRepositoryMock.save).not.toHaveBeenCalled();
    });
  });

  describe('removePassword', () => {
    it('should remove a password successfully', async () => {
      const email = 'test@example.com';
      passwordRepositoryMock.delete.mockResolvedValue({ affected: 1 });

      const result = await passwordService.removePassword(email);

      expect(result).toBe(true);
      expect(passwordRepositoryMock.delete).toHaveBeenCalledWith({
        email,
      });
    });
  });

  describe('validatePassword', () => {
    const validationData = {
      email: 'test@example.com',
      plainText: 'Password123!',
    };

    it('should validate password successfully', async () => {
      const mockPasswordEntity = {
        email: validationData.email,
        hash: 'hashedpassword',
        salt: 'salt123',
      } as PasswordEntity;

      passwordRepositoryMock.findOneBy.mockResolvedValue(mockPasswordEntity);

      // CLAVE: Usamos mockImplementation y una function tradicional (no arrow function)
      // para acceder al contexto 'this' de la instancia creada por el servicio.
      jest
        .spyOn(Password.prototype, 'checkPassword')
        .mockImplementation(function () {
          // Si Stryker inyecta {}, this.hash será undefined
          if (!this.hash || !this.salt) {
            return Promise.resolve(false);
          }
          return Promise.resolve(true);
        });

      const result = await passwordService.validatePassword(
        validationData.email,
        validationData.plainText,
      );

      expect(result.isRight()).toBe(true);
      if (result.isRight()) {
        expect(result.value).toBe(true);
      }
      expect(passwordRepositoryMock.findOneBy).toHaveBeenCalledWith({
        email: validationData.email,
      });
    });

    it('should return Left when user not found', async () => {
      passwordRepositoryMock.findOneBy.mockResolvedValue(null);

      const result = await passwordService.validatePassword(
        'nonexistent@example.com',
        validationData.plainText,
      );
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toBe(
          'nonexistent@example.com password not found',
        );
      }

      expect(passwordRepositoryMock.findOneBy).toHaveBeenCalledWith({
        email: 'nonexistent@example.com',
      });
    });

    it('should return Left when password is invalid', async () => {
      const mockPasswordEntity = {
        email: validationData.email,
        hash: 'hashedpassword',
        salt: 'salt123',
      } as PasswordEntity;

      passwordRepositoryMock.findOneBy.mockResolvedValue(mockPasswordEntity);

      jest.spyOn(Password.prototype, 'checkPassword').mockResolvedValue(false);

      const result = await passwordService.validatePassword(
        validationData.email,
        'wrongpassword',
      );
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toBe(
          `Invalid password for email: ${validationData.email}`,
        );
      }

      expect(passwordRepositoryMock.findOneBy).toHaveBeenCalledWith({
        email: validationData.email,
      });
    });
  });
});
