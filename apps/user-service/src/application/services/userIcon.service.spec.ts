import { Test, TestingModule } from '@nestjs/testing';
import { UserIconService } from './userIcon.service';
import { UserIconRepository } from '../../infrastructure/repositories/userIconRedisRepository';
import { UserIcon } from '../../domain/userIcon';

describe('userIcon service', () => {
  let userIconService: UserIconService;

  const userIconRepositoryMock = {
    save: jest.fn(),
    findById: jest.fn(),
    remove: jest.fn(),
    getAll: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserIconService,
        {
          provide: UserIconRepository,
          useValue: userIconRepositoryMock,
        },
      ],
    }).compile();

    userIconService = module.get<UserIconService>(UserIconService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('uploadIcon', () => {
    it('should upload an icon successfully', async () => {
      const userId = '550e8400-e29b-41d4-a716-446655440000';
      const imageBuffer = Buffer.from('base64encodedimagedata');
      const mockUserIcon = {
        id: { value: userId },
        imageBuffer,
      } as unknown as UserIcon;

      jest.spyOn(UserIcon, 'create').mockReturnValue({
        isLeft: () => false,
        value: mockUserIcon,
      } as any);
      userIconRepositoryMock.save.mockResolvedValue(undefined);

      const result = await userIconService.uploadIcon(userId, imageBuffer);

      expect(result.isRight()).toBe(true);
      if (result.isRight()) {
        expect(result.value).toBe(mockUserIcon);
      }
      expect(UserIcon.create).toHaveBeenCalled();
      expect(userIconRepositoryMock.save).toHaveBeenCalledWith(mockUserIcon);
    });

    it('should return Left when UserIcon.create fails', async () => {
      const userId = '550e8400-e29b-41d4-a716-446655440001';
      const imageBuffer = Buffer.from('invaliddata');
      const errorMessage = 'Invalid image buffer';

      jest.spyOn(UserIcon, 'create').mockReturnValue({
        isLeft: () => true,
        value: { errorMessage },
      } as any);

      const result = await userIconService.uploadIcon(userId, imageBuffer);
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toBe(errorMessage);
      }

      expect(userIconRepositoryMock.save).not.toHaveBeenCalled();
    });
  });

  describe('getIconByUserId', () => {
    it('should get icon by user id successfully', async () => {
      const userId = '550e8400-e29b-41d4-a716-446655440002';
      const mockUserIcon = {
        id: { value: userId },
        imageBuffer: 'base64encodedimagedata',
      } as unknown as UserIcon;

      userIconRepositoryMock.findById.mockResolvedValue(mockUserIcon);

      const result = await userIconService.getIconByUserId(userId);

      expect(result).toBe(mockUserIcon);
      expect(userIconRepositoryMock.findById).toHaveBeenCalledWith(userId);
    });

    it('should return undefined when icon not found', async () => {
      const userId = '550e8400-e29b-41d4-a716-446655440003';
      userIconRepositoryMock.findById.mockResolvedValue(undefined);

      const result = await userIconService.getIconByUserId(userId);

      expect(result).toBeUndefined();
      expect(userIconRepositoryMock.findById).toHaveBeenCalledWith(userId);
    });
  });

  describe('deleteIcon', () => {
    it('should delete an icon successfully', async () => {
      const userId = '550e8400-e29b-41d4-a716-446655440004';
      userIconRepositoryMock.remove.mockResolvedValue(true);

      const result = await userIconService.deleteIcon(userId);

      expect(result).toBe(true);
      expect(userIconRepositoryMock.remove).toHaveBeenCalledWith(userId);
    });

    it('should return false when icon not found', async () => {
      const userId = '550e8400-e29b-41d4-a716-446655440005';
      userIconRepositoryMock.remove.mockResolvedValue(false);

      const result = await userIconService.deleteIcon(userId);

      expect(result).toBe(false);
      expect(userIconRepositoryMock.remove).toHaveBeenCalledWith(userId);
    });
  });

  describe('getAllIcons', () => {
    it('should return all icon user ids successfully', async () => {
      const mockIconIds = [
        '550e8400-e29b-41d4-a716-446655440006',
        '550e8400-e29b-41d4-a716-446655440007',
        '550e8400-e29b-41d4-a716-446655440008',
      ];
      userIconRepositoryMock.getAll.mockResolvedValue(mockIconIds);

      const result = await userIconService.getAllIcons();

      expect(result).toBe(mockIconIds);
      expect(result).toHaveLength(3);
      expect(userIconRepositoryMock.getAll).toHaveBeenCalled();
    });

    it('should return empty array when no icons exist', async () => {
      userIconRepositoryMock.getAll.mockResolvedValue([]);

      const result = await userIconService.getAllIcons();

      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
      expect(userIconRepositoryMock.getAll).toHaveBeenCalled();
    });
  });
});
