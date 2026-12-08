import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from './user.service';
import { UserRepository } from '../../infrastructure/repositories/userMoongoseRepository';
import { User } from '../../domain/user';
import { Name } from '../../domain/name';
import { Email } from '../../domain/email';

describe('User service', () => {
  let userService: UserService;

  const userRepositoryMock = {
    save: jest.fn(),
    findById: jest.fn(),
    remove: jest.fn(),
    findByUsername: jest.fn(),
    findByEmail: jest.fn(),
    getAll: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: UserRepository,
          useValue: userRepositoryMock,
        },
      ],
    }).compile();

    userService = module.get<UserService>(UserService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  describe('create', () => {
    const validUserData = {
      name: 'John',
      surname: 'Doe',
      email: 'john@example.com',
      birthdate: new Date('1990-01-01'),
      username: 'johndoe',
      surname2: 'Smith',
    };

    it('should create a user successfully', async () => {
      const mockUser = {
        id: '123',
        ...validUserData,
      } as unknown as User;

      userRepositoryMock.findByUsername.mockResolvedValue(null);
      userRepositoryMock.findByEmail.mockResolvedValue(null);
      jest.spyOn(User, 'create').mockReturnValue({
        isLeft: () => false,
        isRight: () => true,
        value: mockUser,
      } as any);
      userRepositoryMock.save.mockResolvedValue(mockUser);

      const result = await userService.create(
        validUserData.name,
        validUserData.surname,
        validUserData.email,
        validUserData.birthdate,
        validUserData.username,
        validUserData.surname2,
      );

      expect(result.isRight()).toBe(true);
      if (result.isRight()) {
        expect(result.value).toBe(mockUser);
      }
      expect(userRepositoryMock.findByUsername).toHaveBeenCalledWith(
        validUserData.username,
      );
      expect(userRepositoryMock.findByEmail).toHaveBeenCalledWith(
        validUserData.email,
      );
      expect(userRepositoryMock.save).toHaveBeenCalledWith(mockUser);
    });

    it('should return Left when username already exists', async () => {
      const existingUser = {
        id: '456',
        username: validUserData.username,
      } as unknown as User;
      userRepositoryMock.findByUsername.mockResolvedValue(existingUser);

      const result = await userService.create(
        validUserData.name,
        validUserData.surname,
        validUserData.email,
        validUserData.birthdate,
        validUserData.username,
        validUserData.surname2,
      );
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toBe('Username already exists');
      }

      expect(userRepositoryMock.findByUsername).toHaveBeenCalledWith(
        validUserData.username,
      );
      expect(userRepositoryMock.save).not.toHaveBeenCalled();
    });

    it('should return Left when email already exists', async () => {
      const existingUser = {
        id: '789',
        email: validUserData.email,
      } as unknown as User;
      userRepositoryMock.findByUsername.mockResolvedValue(null);
      userRepositoryMock.findByEmail.mockResolvedValue(existingUser);

      const result = await userService.create(
        validUserData.name,
        validUserData.surname,
        validUserData.email,
        validUserData.birthdate,
        validUserData.username,
        validUserData.surname2,
      );
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toBe('Email already exists');
      }

      expect(userRepositoryMock.findByUsername).toHaveBeenCalledWith(
        validUserData.username,
      );
      expect(userRepositoryMock.findByEmail).toHaveBeenCalledWith(
        validUserData.email,
      );
      expect(userRepositoryMock.save).not.toHaveBeenCalled();
    });

    it('should return Left when User.create fails', async () => {
      const errorMessage = 'Invalid user data';
      userRepositoryMock.findByUsername.mockResolvedValue(null);
      userRepositoryMock.findByEmail.mockResolvedValue(null);
      jest.spyOn(User, 'create').mockReturnValue({
        isLeft: () => true,
        isRight: () => false,
        value: { errorMessage },
      } as any);

      const result = await userService.create(
        validUserData.name,
        validUserData.surname,
        validUserData.email,
        validUserData.birthdate,
        validUserData.username,
        validUserData.surname2,
      );
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toBe(errorMessage);
      }

      expect(userRepositoryMock.save).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const userId = '123';
    const makeExistingUser = (): User => {
      const nameResult = Name.create('John', 'Doe', 'Smith');
      const emailResult = Email.create('john@example.com');

      if (nameResult.isLeft() || emailResult.isLeft()) {
        throw new Error('Expected valid name/email in test setup');
      }

      return new User({
        name: nameResult.value,
        email: emailResult.value,
        birthdate: new Date('1990-01-01'),
        username: 'johndoe11',
        userIconUrl: '',
      });
    };

    it('should update a user successfully', async () => {
      const existingUser = makeExistingUser();
      const updatedData = {
        name: 'Jane',
        surname: 'Smith',
        birthdate: new Date('1992-05-15'),
        username: 'janesmith',
        surname2: 'Johnson',
        iconUrl: 'https://example.com/icon.png',
      };

      userRepositoryMock.findById.mockResolvedValue(existingUser);
      userRepositoryMock.save.mockResolvedValue(existingUser);

      const result = await userService.update(
        userId,
        updatedData.name,
        updatedData.surname,
        updatedData.birthdate,
        updatedData.username,
        updatedData.surname2,
        updatedData.iconUrl,
      );

      expect(result.isRight()).toBe(true);
      if (result.isRight()) {
        expect(result.value).toBe(existingUser);
      }
      expect(existingUser.name).toBe(updatedData.name);
      expect(existingUser.surname).toBe(updatedData.surname);
      expect(existingUser.birthdate).toBe(updatedData.birthdate);
      expect(existingUser.username).toBe(updatedData.username);
      expect(existingUser.surname2).toBe(updatedData.surname2);
      expect(existingUser.userIconUrl).toBe(updatedData.iconUrl);
      expect(userRepositoryMock.findById).toHaveBeenCalledWith(userId);
      expect(userRepositoryMock.save).toHaveBeenCalledWith(existingUser);
    });

    it('should update only provided fields', async () => {
      const existingUser = makeExistingUser();
      const originalName = existingUser.name;
      const newSurname = 'UpdatedSurname';

      userRepositoryMock.findById.mockResolvedValue(existingUser);
      userRepositoryMock.save.mockResolvedValue(existingUser);

      const result = await userService.update(userId, undefined, newSurname);

      expect(result.isRight()).toBe(true);
      if (result.isRight()) {
        expect(result.value.name).toBe(originalName);
        expect(result.value.surname).toBe(newSurname);
      }
      expect(userRepositoryMock.findById).toHaveBeenCalledWith(userId);
      expect(userRepositoryMock.save).toHaveBeenCalledWith(existingUser);
    });

    it('should return Left when name update is invalid', async () => {
      const existingUser = makeExistingUser();

      userRepositoryMock.findById.mockResolvedValue(existingUser);

      const result = await userService.update(userId, 'John123@#');

      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toContain('Name format is invalid');
      }
      expect(userRepositoryMock.save).not.toHaveBeenCalled();
    });

    it('should return Left when user not found', async () => {
      userRepositoryMock.findById.mockResolvedValue(null);

      const result = await userService.update(userId, 'NewName');
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toBe(
          `User not found with id ${userId}`,
        );
      }

      expect(userRepositoryMock.findById).toHaveBeenCalledWith(userId);
      expect(userRepositoryMock.save).not.toHaveBeenCalled();
    });

    it('should not update birthdate if invalid date provided', async () => {
      const existingUser = makeExistingUser();
      const invalidDate = new Date('invalid');
      const originalBirthdate = existingUser.birthdate;

      userRepositoryMock.findById.mockResolvedValue(existingUser);
      userRepositoryMock.save.mockResolvedValue(existingUser);

      await userService.update(userId, undefined, undefined, invalidDate);

      expect(existingUser.birthdate).toBe(originalBirthdate);
      expect(userRepositoryMock.save).toHaveBeenCalledWith(existingUser);
    });
  });

  describe('remove', () => {
    it('should remove a user successfully', async () => {
      const userId = '123';
      userRepositoryMock.remove.mockResolvedValue(true);

      const result = await userService.remove(userId);

      expect(result).toBe(true);
      expect(userRepositoryMock.remove).toHaveBeenCalledWith(userId);
    });

    it('should return false when user not found', async () => {
      const userId = 'nonexistent';
      userRepositoryMock.remove.mockResolvedValue(false);

      const result = await userService.remove(userId);

      expect(result).toBe(false);
      expect(userRepositoryMock.remove).toHaveBeenCalledWith(userId);
    });
  });

  describe('findById', () => {
    it('should find a user by id', async () => {
      const userId = '123';
      const mockUser = {
        id: userId,
        name: 'John',
        username: 'johndoe',
      } as unknown as User;
      userRepositoryMock.findById.mockResolvedValue(mockUser);

      const result = await userService.findById(userId);

      expect(result).toBe(mockUser);
      expect(userRepositoryMock.findById).toHaveBeenCalledWith(userId);
    });

    it('should return undefined when user not found', async () => {
      const userId = 'nonexistent';
      userRepositoryMock.findById.mockResolvedValue(undefined);

      const result = await userService.findById(userId);

      expect(result).toBeUndefined();
      expect(userRepositoryMock.findById).toHaveBeenCalledWith(userId);
    });
  });

  describe('findByUsername', () => {
    it('should find a user by username', async () => {
      const username = 'johndoe';
      const mockUser = {
        id: '123',
        username,
        name: 'John',
      } as unknown as User;
      userRepositoryMock.findByUsername.mockResolvedValue(mockUser);

      const result = await userService.findByUsername(username);

      expect(result).toBe(mockUser);
      expect(userRepositoryMock.findByUsername).toHaveBeenCalledWith(username);
    });

    it('should return undefined when user not found', async () => {
      const username = 'nonexistent';
      userRepositoryMock.findByUsername.mockResolvedValue(undefined);

      const result = await userService.findByUsername(username);

      expect(result).toBeUndefined();
      expect(userRepositoryMock.findByUsername).toHaveBeenCalledWith(username);
    });
  });

  describe('findByEmail', () => {
    it('should find a user by email', async () => {
      const email = 'john@example.com';
      const mockUser = {
        id: '123',
        email,
        name: 'John',
      } as unknown as User;
      userRepositoryMock.findByEmail.mockResolvedValue(mockUser);

      const result = await userService.findByEmail(email);

      expect(result).toBe(mockUser);
      expect(userRepositoryMock.findByEmail).toHaveBeenCalledWith(email);
    });

    it('should return undefined when user not found', async () => {
      const email = 'nonexistent@example.com';
      userRepositoryMock.findByEmail.mockResolvedValue(undefined);

      const result = await userService.findByEmail(email);

      expect(result).toBeUndefined();
      expect(userRepositoryMock.findByEmail).toHaveBeenCalledWith(email);
    });
  });

  describe('getAll', () => {
    it('should return all users', async () => {
      const mockUsers = [
        { id: '1', name: 'John', username: 'john' },
        { id: '2', name: 'Jane', username: 'jane' },
        { id: '3', name: 'Bob', username: 'bob' },
      ] as unknown as User[];
      userRepositoryMock.getAll.mockResolvedValue(mockUsers);

      const result = await userService.getAll();

      expect(result).toBe(mockUsers);
      expect(result).toHaveLength(3);
      expect(userRepositoryMock.getAll).toHaveBeenCalled();
    });

    it('should return empty array when no users exist', async () => {
      userRepositoryMock.getAll.mockResolvedValue([]);

      const result = await userService.getAll();

      expect(result).toEqual([]);
      expect(userRepositoryMock.getAll).toHaveBeenCalled();
    });
  });
});
