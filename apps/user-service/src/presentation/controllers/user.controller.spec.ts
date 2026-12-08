import { Test, TestingModule } from '@nestjs/testing';
import { expect } from '@jest/globals';
import { UserController } from './user.controller';
import { UserService } from '../../application/services/user.service';
import { CreateUserDto } from '../dtos/CreateUserDto';
import { PasswordService } from '../../application/services/password.service';
import { UserIconService } from '../../application/services/userIcon.service';

describe('User Controller', () => {
  let userController: UserController;

  const mockUserService = {
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    findById: jest.fn(),
    findByUsername: jest.fn(),
    findByEmail: jest.fn(),
    getAll: jest.fn(),
  };

  const mockPasswordService = {
    createPassword: jest.fn(),
    removePassword: jest.fn(),
    validatePassword: jest.fn(),
  };

  const mockUserIconService = {
    uploadIcon: jest.fn(),
    getIconByUserId: jest.fn(),
    deleteIcon: jest.fn(),
    getAllIcons: jest.fn(),
  };

  beforeEach(async () => {
    const userModule: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [UserService, PasswordService, UserIconService],
    })
      .overrideProvider(UserService)
      .useValue(mockUserService)
      .overrideProvider(PasswordService)
      .useValue(mockPasswordService)
      .overrideProvider(UserIconService)
      .useValue(mockUserIconService)
      .compile();

    userController = userModule.get<UserController>(UserController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const mockUsers = [
    {
      id: '1',
      name: 'John',
      surname: 'Doe',
      surname2: 'Smith',
      username: 'johndoe123',
      email: 'john.doe@example.com',
      birthdate: new Date('1990-01-15'),
      userIconUrl: 'https://example.com/icons/john.png',
    },
    {
      id: '2',
      name: 'Jane',
      surname: 'Wilson',
      username: 'janewilson',
      email: 'jane.wilson@example.com',
      birthdate: new Date('1992-05-20'),
    },
    {
      id: '3',
      name: 'María',
      surname: 'García',
      surname2: 'López',
      username: 'mariagarcia',
      email: 'maria.garcia@example.com',
      birthdate: new Date('1988-11-30'),
      userIconUrl: 'https://example.com/icons/maria.png',
    },
  ];

  // Helper function to create mock user entities
  const createMockUserEntity = (index: number) => ({
    id: { value: mockUsers[index].id },
    name: mockUsers[index].name,
    surname: mockUsers[index].surname,
    surname2: mockUsers[index].surname2,
    username: mockUsers[index].username,
    email: mockUsers[index].email,
    birthdate: mockUsers[index].birthdate,
    userIconUrl: mockUsers[index].userIconUrl,
  });

  const mockRequest = {
    protocol: 'http',
    get: jest.fn().mockReturnValue('localhost:3000'),
    originalUrl: '/users',
  } as any;

  const mockResponse = {
    setHeader: jest.fn(),
    status: jest.fn().mockReturnThis(),
    location: jest.fn().mockReturnThis(),
    send: jest.fn(),
    json: jest.fn().mockReturnValue({
      id: '1',
      name: mockUsers[0].name,
      surname: mockUsers[0].surname,
      surname2: mockUsers[0].surname2,
      email: mockUsers[0].email,
      username: mockUsers[0].username,
      birthdate: mockUsers[0].birthdate.toISOString(),
      userIconUrl: mockUsers[0].userIconUrl,
    }),
  } as any;

  describe('create', () => {
    it('should create a user and return the user DTO', async () => {
      const createUserDto: CreateUserDto = {
        name: mockUsers[0].name,
        surname: mockUsers[0].surname,
        surname2: mockUsers[0].surname2,
        username: mockUsers[0].username,
        email: mockUsers[0].email,
        birthdate: mockUsers[0].birthdate.toISOString(),
        password: 'SecurePass123',
      };

      const mockUser = createMockUserEntity(0);

      mockUserService.create.mockResolvedValue({
        isLeft: () => false,
        value: mockUser,
      });
      mockPasswordService.createPassword.mockResolvedValue({
        isLeft: () => false,
        value: {},
      });

      await userController.create(mockRequest, mockResponse, createUserDto);

      expect(mockUserService.create).toHaveBeenCalledWith(
        createUserDto.name,
        createUserDto.surname,
        createUserDto.email,
        new Date(createUserDto.birthdate),
        createUserDto.username,
        createUserDto.surname2,
      );
      expect(mockPasswordService.createPassword).toHaveBeenCalledWith(
        createUserDto.email,
        createUserDto.password,
      );
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'Location',
        'http://localhost:3000/users/1',
      );
      expect(mockUserService.create).toHaveBeenCalledTimes(1);
      expect(mockPasswordService.createPassword).toHaveBeenCalledTimes(1);
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalled();
    });

    it('should rollback user creation if password creation fails', async () => {
      const createUserDto: CreateUserDto = {
        name: mockUsers[0].name,
        surname: mockUsers[0].surname,
        surname2: mockUsers[0].surname2,
        username: mockUsers[0].username,
        email: mockUsers[0].email,
        birthdate: mockUsers[0].birthdate.toISOString(),
        password: 'SecurePass123',
      };

      const mockUser = createMockUserEntity(0);

      mockUserService.create.mockResolvedValue({
        isLeft: () => false,
        value: mockUser,
      });
      mockPasswordService.createPassword.mockRejectedValue(
        new Error('Password service error'),
      );
      mockUserService.remove.mockResolvedValue(undefined);

      await expect(
        userController.create(mockRequest, mockResponse, createUserDto),
      ).rejects.toThrow('Password service error');

      expect(mockUserService.create).toHaveBeenCalledWith(
        createUserDto.name,
        createUserDto.surname,
        createUserDto.email,
        new Date(createUserDto.birthdate),
        createUserDto.username,
        createUserDto.surname2,
      );
      expect(mockPasswordService.createPassword).toHaveBeenCalledWith(
        createUserDto.email,
        createUserDto.password,
      );
      expect(mockUserService.remove).toHaveBeenCalledWith('1');
    });

    it('should throw BadRequestException if password is missing', async () => {
      const createUserDto: CreateUserDto = {
        name: mockUsers[0].name,
        surname: mockUsers[0].surname,
        surname2: mockUsers[0].surname2,
        username: mockUsers[0].username,
        email: mockUsers[0].email,
        birthdate: mockUsers[0].birthdate.toISOString(),
      };

      mockUserService.create.mockResolvedValue({
        isLeft: () => false,
        value: createMockUserEntity(0),
      });
      mockUserService.remove.mockResolvedValue(undefined);

      await expect(
        userController.create(mockRequest, mockResponse, createUserDto),
      ).rejects.toThrow('Password is required');

      expect(mockUserService.create).toHaveBeenCalledTimes(1);
      expect(mockPasswordService.createPassword).not.toHaveBeenCalled();
      expect(mockUserService.remove).toHaveBeenCalledTimes(1);
    });
  });

  describe('update', () => {
    it('should update a user and return the updated user DTO', async () => {
      const updateUserDto = {
        name: 'John Updated',
        surname: 'Doe Updated',
        surname2: 'Smith Updated',
        username: 'johnupdated',
        birthdate: new Date('1990-01-15').toISOString(),
        password: 'SecurePass123',
      };

      const existingUser = createMockUserEntity(0);

      const updatedUser = {
        ...createMockUserEntity(0),
        name: updateUserDto.name,
        surname: updateUserDto.surname,
        surname2: updateUserDto.surname2,
        username: updateUserDto.username,
        birthdate: new Date(updateUserDto.birthdate),
      };

      mockUserService.findById.mockResolvedValue(existingUser);
      mockPasswordService.validatePassword.mockResolvedValue(true);
      mockUserService.update.mockResolvedValue({
        isLeft: () => false,
        value: updatedUser,
      });

      await userController.update(
        '1',
        mockRequest,
        mockResponse,
        updateUserDto,
      );

      expect(mockUserService.findById).toHaveBeenCalledWith('1');
      expect(mockPasswordService.validatePassword).toHaveBeenCalledWith(
        existingUser.email,
        updateUserDto.password,
      );
      expect(mockUserService.update).toHaveBeenCalledWith(
        '1',
        updateUserDto.name,
        updateUserDto.surname,
        new Date(updateUserDto.birthdate),
        updateUserDto.username,
        updateUserDto.surname2,
      );
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'Location',
        'http://localhost:3000/users/1',
      );
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalled();
    });

    it('should throw NotFoundException if user does not exist', async () => {
      const updateUserDto = {
        name: 'John Updated',
        surname: 'Doe Updated',
        surname2: 'Smith Updated',
        username: 'johnupdated',
        birthdate: new Date('1990-01-15').toISOString(),
        password: 'SecurePass123',
      };

      mockUserService.findById.mockResolvedValue(null);

      await expect(
        userController.update('999', mockRequest, mockResponse, updateUserDto),
      ).rejects.toThrow('User not found');

      expect(mockUserService.findById).toHaveBeenCalledWith('999');
      expect(mockPasswordService.validatePassword).not.toHaveBeenCalled();
      expect(mockUserService.update).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if password is invalid', async () => {
      const updateUserDto = {
        name: 'John Updated',
        surname: 'Doe Updated',
        surname2: 'Smith Updated',
        username: 'johnupdated',
        birthdate: new Date('1990-01-15').toISOString(),
        password: 'WrongPassword',
      };

      const existingUser = createMockUserEntity(0);

      mockUserService.findById.mockResolvedValue(existingUser);
      mockPasswordService.validatePassword.mockResolvedValue(false);

      await expect(
        userController.update('1', mockRequest, mockResponse, updateUserDto),
      ).rejects.toThrow('Invalid password');

      expect(mockUserService.findById).toHaveBeenCalledWith('1');
      expect(mockPasswordService.validatePassword).toHaveBeenCalledWith(
        existingUser.email,
        updateUserDto.password,
      );
      expect(mockUserService.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should successfully remove a user and return 204', async () => {
      const userId = '1';

      const existingUser = createMockUserEntity(0);

      mockUserService.findById.mockResolvedValue(existingUser);
      mockUserService.remove.mockResolvedValue(true);
      mockPasswordService.removePassword.mockResolvedValue(true);
      mockUserIconService.deleteIcon.mockResolvedValue(true);

      await userController.remove(userId, mockRequest, mockResponse);

      expect(mockUserService.findById).toHaveBeenCalledWith('1');
      expect(mockUserService.remove).toHaveBeenCalledWith('1');
      expect(mockPasswordService.removePassword).toHaveBeenCalledWith(
        existingUser.email,
      );
      expect(mockUserIconService.deleteIcon).toHaveBeenCalledWith('1');
      expect(mockResponse.status).toHaveBeenCalledWith(204);
      expect(mockResponse.send).toHaveBeenCalled();
    });

    it('should throw NotFoundException if user does not exist', async () => {
      const userId = '999';

      mockUserService.findById.mockResolvedValue(null);

      await expect(
        userController.remove(userId, mockRequest, mockResponse),
      ).rejects.toThrow('User not found');

      expect(mockUserService.findById).toHaveBeenCalledWith('999');
      expect(mockUserService.remove).not.toHaveBeenCalled();
      expect(mockPasswordService.removePassword).not.toHaveBeenCalled();
      expect(mockUserIconService.deleteIcon).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if user could not be deleted', async () => {
      const userId = '1';

      const existingUser = createMockUserEntity(0);

      mockUserService.findById.mockResolvedValue(existingUser);
      mockUserService.remove.mockResolvedValue(false);

      await expect(
        userController.remove(userId, mockRequest, mockResponse),
      ).rejects.toThrow('User could not be deleted');

      expect(mockUserService.findById).toHaveBeenCalledWith('1');
      expect(mockUserService.remove).toHaveBeenCalledWith('1');
      expect(mockPasswordService.removePassword).not.toHaveBeenCalled();
      expect(mockUserIconService.deleteIcon).not.toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should find a user by id and return the user DTO', async () => {
      const userId = '1';

      const existingUser = createMockUserEntity(0);

      mockUserService.findById.mockResolvedValue(existingUser);

      await userController.findById(userId, mockRequest, mockResponse);

      expect(mockUserService.findById).toHaveBeenCalledWith('1');
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        id: '1',
        name: mockUsers[0].name,
        surname: mockUsers[0].surname,
        surname2: mockUsers[0].surname2,
        email: mockUsers[0].email,
        username: mockUsers[0].username,
        birthdate: mockUsers[0].birthdate.toISOString(),
        userIconUrl: mockUsers[0].userIconUrl,
      });
    });

    it('should throw NotFoundException if user with id does not exist', async () => {
      const userId = '999';

      mockUserService.findById.mockResolvedValue(null);

      await expect(
        userController.findById(userId, mockRequest, mockResponse),
      ).rejects.toThrow('User not found');

      expect(mockUserService.findById).toHaveBeenCalledWith('999');
      expect(mockResponse.status).not.toHaveBeenCalled();
      expect(mockResponse.json).not.toHaveBeenCalled();
    });
  });

  describe('findByUsername', () => {
    it('should find a user by username and return the user DTO', async () => {
      const username = 'johndoe123';

      const existingUser = createMockUserEntity(0);

      mockUserService.findByUsername.mockResolvedValue(existingUser);

      await userController.findByUsername(username, mockRequest, mockResponse);

      expect(mockUserService.findByUsername).toHaveBeenCalledWith('johndoe123');
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        id: '1',
        name: mockUsers[0].name,
        surname: mockUsers[0].surname,
        surname2: mockUsers[0].surname2,
        email: mockUsers[0].email,
        username: mockUsers[0].username,
        birthdate: mockUsers[0].birthdate.toISOString(),
        userIconUrl: mockUsers[0].userIconUrl,
      });
    });

    it('should throw NotFoundException if user with username does not exist', async () => {
      const username = 'nonexistentuser';

      mockUserService.findByUsername.mockResolvedValue(null);

      await expect(
        userController.findByUsername(username, mockRequest, mockResponse),
      ).rejects.toThrow('User not found');

      expect(mockUserService.findByUsername).toHaveBeenCalledWith(
        'nonexistentuser',
      );
      expect(mockResponse.status).not.toHaveBeenCalled();
      expect(mockResponse.json).not.toHaveBeenCalled();
    });
  });

  describe('getAll', () => {
    it('should return all users with location links', async () => {
      const allUsers = [
        createMockUserEntity(0),
        createMockUserEntity(1),
        createMockUserEntity(2),
      ];

      mockUserService.getAll.mockResolvedValue(allUsers);

      await userController.getAll({} as any, mockRequest, mockResponse);

      expect(mockUserService.getAll).toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith([
        {
          id: '1',
          username: mockUsers[0].username,
          email: mockUsers[0].email,
          location: 'http://localhost:3000/users/1',
        },
        {
          id: '2',
          username: mockUsers[1].username,
          email: mockUsers[1].email,
          location: 'http://localhost:3000/users/2',
        },
        {
          id: '3',
          username: mockUsers[2].username,
          email: mockUsers[2].email,
          location: 'http://localhost:3000/users/3',
        },
      ]);
    });

    it('should return empty array when no users exist', async () => {
      mockUserService.getAll.mockResolvedValue([]);

      await userController.getAll({} as any, mockRequest, mockResponse);

      expect(mockUserService.getAll).toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith([]);
    });
  });
});
