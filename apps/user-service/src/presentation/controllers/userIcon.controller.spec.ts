import { Test, TestingModule } from '@nestjs/testing';
import { expect } from '@jest/globals';
import { UserService } from '../../application/services/user.service';
import { UserIconService } from '../../application/services/userIcon.service';
import {
  UserIconController,
  UserIconAdminController,
} from './userIcon.controller';

describe('User Icon Controller', () => {
  let userIconController: UserIconController;

  const mockUserService = {
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    findById: jest.fn(),
    findByUsername: jest.fn(),
    findByEmail: jest.fn(),
    getAll: jest.fn(),
  };

  const mockUserIconService = {
    uploadIcon: jest.fn(),
    getIconByUserId: jest.fn(),
    deleteIcon: jest.fn(),
    getAllIcons: jest.fn(),
  };

  beforeEach(async () => {
    const userModule: TestingModule = await Test.createTestingModule({
      controllers: [UserIconController],
      providers: [UserService, UserIconService],
    })
      .overrideProvider(UserService)
      .useValue(mockUserService)
      .overrideProvider(UserIconService)
      .useValue(mockUserIconService)
      .compile();

    userIconController = userModule.get<UserIconController>(UserIconController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // Mock user icons with valid base64 PNG data (1x1 pixel images)
  const mockUserIcons = [
    {
      id: '1',
      // Red 1x1 pixel PNG
      imageBuffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
        'base64',
      ),
    },
    {
      id: '2',
      // Green 1x1 pixel PNG
      imageBuffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAEBgIApD5fRAAAAABJRU5ErkJggg==',
        'base64',
      ),
    },
    {
      id: '3',
      // Blue 1x1 pixel PNG
      imageBuffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwADBwIAMCbHYQAAAABJRU5ErkJggg==',
        'base64',
      ),
    },
  ];

  // Helper function to create mock user icon entities
  const createMockUserIconEntity = (index: number) => ({
    id: { value: mockUserIcons[index].id },
    imageBuffer: mockUserIcons[index].imageBuffer,
  });

  const mockRequest = {
    protocol: 'http',
    get: jest.fn().mockReturnValue('localhost:3000'),
    originalUrl: '/users/1/icon',
  } as any;

  const mockResponse = {
    setHeader: jest.fn(),
    status: jest.fn().mockReturnThis(),
    location: jest.fn().mockReturnThis(),
    send: jest.fn(),
    json: jest.fn(),
  } as any;

  describe('uploadIcon', () => {
    it('should upload an icon and return the icon DTO', async () => {
      const userId = '1';
      const mockFile = {
        buffer: mockUserIcons[0].imageBuffer,
        originalname: 'icon.png',
        mimetype: 'image/png',
      } as any;

      const mockUser = {
        id: { value: userId },
        name: 'John',
        surname: 'Doe',
        surname2: 'Smith',
        username: 'johndoe',
        email: 'john@example.com',
        birthdate: new Date('1990-01-01'),
      };

      const mockIcon = createMockUserIconEntity(0);

      mockUserService.findById.mockResolvedValue(mockUser);
      mockUserIconService.uploadIcon.mockResolvedValue({
        isLeft: () => false,
        value: mockIcon,
      });
      mockUserService.update.mockResolvedValue({
        isLeft: () => false,
        value: mockUser,
      });

      await userIconController.uploadIcon(
        userId,
        mockRequest,
        mockResponse,
        mockFile,
      );

      expect(mockUserService.findById).toHaveBeenCalledWith(userId);
      expect(mockUserIconService.uploadIcon).toHaveBeenCalledWith(
        userId,
        expect.any(Buffer),
      );
      expect(mockUserService.update).toHaveBeenCalledWith(
        userId,
        mockUser.name,
        mockUser.surname,
        mockUser.birthdate,
        mockUser.username,
        mockUser.surname2,
        'http://localhost:3000/users/1/icon',
      );
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.location).toHaveBeenCalledWith(
        'http://localhost:3000/users/1/icon',
      );
      expect(mockResponse.json).toHaveBeenCalledWith({
        id: '1',
        location: 'http://localhost:3000/users/1/icon',
      });
    });

    it('should throw BadRequestException if no file is uploaded', async () => {
      const userId = '1';

      await expect(
        userIconController.uploadIcon(
          userId,
          mockRequest,
          mockResponse,
          undefined as any,
        ),
      ).rejects.toThrow('No file uploaded');

      expect(mockUserService.findById).not.toHaveBeenCalled();
      expect(mockUserIconService.uploadIcon).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if user does not exist', async () => {
      const userId = '999';
      const mockFile = {
        buffer: mockUserIcons[0].imageBuffer,
        originalname: 'icon.png',
        mimetype: 'image/png',
      } as any;

      mockUserService.findById.mockResolvedValue(null);

      await expect(
        userIconController.uploadIcon(
          userId,
          mockRequest,
          mockResponse,
          mockFile,
        ),
      ).rejects.toThrow('User not found with id 999');

      expect(mockUserService.findById).toHaveBeenCalledWith(userId);
      expect(mockUserIconService.uploadIcon).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if upload fails', async () => {
      const userId = '1';
      const mockFile = {
        buffer: mockUserIcons[0].imageBuffer,
        originalname: 'icon.png',
        mimetype: 'image/png',
      } as any;

      const mockUser = {
        id: { value: userId },
        name: 'John',
        surname: 'Doe',
        surname2: 'Smith',
        username: 'johndoe',
        email: 'john@example.com',
        birthdate: new Date('1990-01-01'),
      };

      mockUserService.findById.mockResolvedValue(mockUser);
      mockUserIconService.uploadIcon.mockRejectedValue(
        new Error('Upload failed'),
      );

      await expect(
        userIconController.uploadIcon(
          userId,
          mockRequest,
          mockResponse,
          mockFile,
        ),
      ).rejects.toThrow('Upload failed');

      expect(mockUserService.findById).toHaveBeenCalledWith(userId);
      expect(mockUserIconService.uploadIcon).toHaveBeenCalled();
    });
  });

  describe('getIcon', () => {
    it('should return the user icon as an image buffer', async () => {
      const userId = '1';
      const mockIcon = createMockUserIconEntity(0);

      mockUserIconService.getIconByUserId.mockResolvedValue(mockIcon);

      await userIconController.getIcon(userId, mockResponse);

      const expectedBuffer = mockUserIcons[0].imageBuffer;

      expect(mockUserIconService.getIconByUserId).toHaveBeenCalledWith(userId);
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'image/png',
      );
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'Content-Length',
        expectedBuffer.length,
      );
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'Content-Disposition',
        `inline; filename="user-${userId}-icon.png"`,
      );
      expect(mockResponse.send).toHaveBeenCalledWith(expectedBuffer);
    });

    it('should throw NotFoundException if icon does not exist', async () => {
      const userId = '999';

      mockUserIconService.getIconByUserId.mockResolvedValue(null);

      await expect(
        userIconController.getIcon(userId, mockResponse),
      ).rejects.toThrow('Icon not found for user 999');

      expect(mockUserIconService.getIconByUserId).toHaveBeenCalledWith(userId);
      expect(mockResponse.send).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if image buffer is missing', async () => {
      const userId = '1';
      const mockIcon = {
        id: { value: '1' },
        imageBuffer: undefined,
      };

      mockUserIconService.getIconByUserId.mockResolvedValue(mockIcon);

      await expect(
        userIconController.getIcon(userId, mockResponse),
      ).rejects.toThrow('No image data found for this user');

      expect(mockUserIconService.getIconByUserId).toHaveBeenCalledWith(userId);
      expect(mockResponse.send).not.toHaveBeenCalled();
    });
  });

  describe('deleteIcon', () => {
    it('should delete an icon and return 204', async () => {
      const userId = '1';
      const mockUser = {
        id: { value: userId },
        name: 'John',
        surname: 'Doe',
        surname2: 'Smith',
        username: 'johndoe',
        email: 'john@example.com',
        birthdate: new Date('1990-01-01'),
      };

      mockUserService.findById.mockResolvedValue(mockUser);
      mockUserService.update.mockResolvedValue(mockUser);
      mockUserIconService.deleteIcon.mockResolvedValue(true);

      await userIconController.deleteIcon(userId, mockRequest, mockResponse);

      expect(mockUserService.findById).toHaveBeenCalledWith(userId);
      expect(mockUserService.update).toHaveBeenCalledWith(
        userId,
        mockUser.name,
        mockUser.surname,
        mockUser.birthdate,
        mockUser.username,
        mockUser.surname2,
        '',
      );
      expect(mockUserIconService.deleteIcon).toHaveBeenCalledWith(userId);
      expect(mockResponse.status).toHaveBeenCalledWith(204);
      expect(mockResponse.send).toHaveBeenCalled();
    });

    it('should throw NotFoundException if user does not exist', async () => {
      const userId = '999';

      mockUserService.findById.mockResolvedValue(null);

      await expect(
        userIconController.deleteIcon(userId, mockRequest, mockResponse),
      ).rejects.toThrow('User not found with id 999');

      expect(mockUserService.findById).toHaveBeenCalledWith(userId);
      expect(mockUserIconService.deleteIcon).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if icon does not exist', async () => {
      const userId = '1';
      const mockUser = {
        id: { value: userId },
        name: 'John',
        surname: 'Doe',
        surname2: 'Smith',
        username: 'johndoe',
        email: 'john@example.com',
        birthdate: new Date('1990-01-01'),
      };

      mockUserService.findById.mockResolvedValue(mockUser);
      mockUserService.update.mockResolvedValue(mockUser);
      mockUserIconService.deleteIcon.mockResolvedValue(false);

      await expect(
        userIconController.deleteIcon(userId, mockRequest, mockResponse),
      ).rejects.toThrow('Icon not found for user 1');

      expect(mockUserService.findById).toHaveBeenCalledWith(userId);
      expect(mockUserIconService.deleteIcon).toHaveBeenCalledWith(userId);
    });
  });

  describe('getAllIcons (Admin)', () => {});
});

describe('User Icon Admin Controller', () => {
  let userIconAdminController: UserIconAdminController;

  const mockUserIconService = {
    uploadIcon: jest.fn(),
    getIconByUserId: jest.fn(),
    deleteIcon: jest.fn(),
    getAllIcons: jest.fn(),
  };

  beforeEach(async () => {
    const userModule: TestingModule = await Test.createTestingModule({
      controllers: [UserIconAdminController],
      providers: [UserIconService],
    })
      .overrideProvider(UserIconService)
      .useValue(mockUserIconService)
      .compile();

    userIconAdminController = userModule.get<UserIconAdminController>(
      UserIconAdminController,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const mockUserIcons = [
    {
      id: '1',
      imageBuffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
        'base64',
      ),
    },
    {
      id: '2',
      imageBuffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAEBgIApD5fRAAAAABJRU5ErkJggg==',
        'base64',
      ),
    },
    {
      id: '3',
      imageBuffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwADBwIAMCbHYQAAAABJRU5ErkJggg==',
        'base64',
      ),
    },
  ];

  const mockRequest = {
    protocol: 'http',
    get: jest.fn().mockReturnValue('localhost:3000'),
    originalUrl: '/icons',
  } as any;

  const mockResponse = {
    setHeader: jest.fn(),
    status: jest.fn().mockReturnThis(),
    location: jest.fn().mockReturnThis(),
    send: jest.fn(),
    json: jest.fn(),
  } as any;

  describe('getAllIcons', () => {
    it('should return all icons with location links', async () => {
      const allIcons = [
        mockUserIcons[0].id,
        mockUserIcons[1].id,
        mockUserIcons[2].id,
      ];

      mockUserIconService.getAllIcons.mockResolvedValue(allIcons);

      await userIconAdminController.getAllIcons(
        {} as any,
        mockRequest,
        mockResponse,
      );

      expect(mockUserIconService.getAllIcons).toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith([
        {
          id: '1',
          location: 'http://localhost:3000/users/1/icon',
        },
        {
          id: '2',
          location: 'http://localhost:3000/users/2/icon',
        },
        {
          id: '3',
          location: 'http://localhost:3000/users/3/icon',
        },
      ]);
    });

    it('should return empty array when no icons exist', async () => {
      mockUserIconService.getAllIcons.mockResolvedValue([]);

      await userIconAdminController.getAllIcons(
        {} as any,
        mockRequest,
        mockResponse,
      );

      expect(mockUserIconService.getAllIcons).toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith([]);
    });
  });
});
