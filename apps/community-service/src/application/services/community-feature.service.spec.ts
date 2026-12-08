import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { CommunityFeatureService } from './community-feature.service';
import { Community } from '../../domain/entities/community.model';
import { Admin } from '../../domain/entities/admin.model';
import { UniqueEntityID } from '@app/shared';
import { Cause } from '../../domain/entities/cause.model';
import { Action } from '../../domain/entities/action.model';
import { ActionType, CauseStatus } from '../../domain/entities/enums';
import { CommunityBannerRepository } from '../../infrastructure/persistence/redis/repositories/communityBannerRedis.repository';

const COM_ID = '98064436-1130-47d0-928d-d558117d8424';
const ADMIN_ID_0 = '550e8400-e29b-41d4-a716-446655440000';
const CAUSE_ID = '123e4567-e89b-12d3-a456-426614174001';
const CAUSE_ID_2 = '123e4567-e89b-12d3-a456-426614174999';
const ACTION_ID = '123e4567-e89b-12d3-a456-426614174002';

const getFutureDate = (daysAhead = 30) => {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return date;
};

const mockMongoRepository = {
  save: jest.fn(),
  findById: jest.fn(),
  findAll: jest.fn(),
  delete: jest.fn(),
  findByName: jest.fn(),
  isAdmin: jest.fn(),
  getUserHistory: jest.fn(),
  removeUserFromAllCommunities: jest.fn(),
};

const mockNeo4jRepository = {
  save: jest.fn(),
  delete: jest.fn(),
  getUserHistory: jest.fn(),
};

const mockBannerRepository = {
  remove: jest.fn(),
};

const mockMessageBus = {
  publish: jest.fn(),
};

describe('CommunityFeatureService', () => {
  let service: CommunityFeatureService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommunityFeatureService,
        { provide: 'NEO4J_REPO', useValue: mockNeo4jRepository },
        { provide: 'MONGO_REPO', useValue: mockMongoRepository },
        { provide: CommunityBannerRepository, useValue: mockBannerRepository },
        { provide: 'MESSAGE_BUS', useValue: mockMessageBus },
      ],
    }).compile();

    service = module.get<CommunityFeatureService>(CommunityFeatureService);
  });

  const createTestCommunity = (adminsCount: number) => {
    const admins: Admin[] = [];
    if (adminsCount > 0)
      admins.push(Admin.create({ id: ADMIN_ID_0, name: 'Admin 1' }).value);

    const testAction = Action.create(
      {
        name: 'Limpieza',
        description: 'Desc',
        ubi: 'Playa',
        type: ActionType.OTHER,
        startDate: new Date(),
        endDate: new Date(),
        participants: [],
      },
      UniqueEntityID.create(ACTION_ID),
    ).value;

    const testCause = Cause.create(
      {
        name: 'Causa 1',
        description: 'Desc',
        ubi: 'Madrid',
        objectives: [],
        ods: [],
        status: CauseStatus.OPEN,
        deadline: getFutureDate(),
        actions: [testAction],
      },
      UniqueEntityID.create(CAUSE_ID),
    ).value;

    const testCause2 = Cause.create(
      {
        name: 'Causa 2',
        description: 'Desc',
        ubi: 'Barcelona',
        objectives: [],
        ods: [],
        status: CauseStatus.OPEN,
        deadline: getFutureDate(),
        actions: [],
      },
      UniqueEntityID.create(CAUSE_ID_2),
    ).value;

    return Community.create(
      {
        name: 'Comunidad Test',
        description: 'Descripción válida',
        ubi: 'Madrid',
        creationYear: new Date(),
        active: true,
        bannerUrl: 'http://banner.url',
        admins,
        causes: [testCause, testCause2],
        members: [],
      },
      UniqueEntityID.create(COM_ID),
    ).value;
  };

  // 1. CREATION AND RETRIEVAL
  describe('Creation and Retrieval', () => {
    it('should create a community with valid data', async () => {
      const validDto = {
        name: 'Comunidad Válida',
        description: 'OK',
        ubi: 'Vigo',
        bannerUrl: 'http://img.com',
        admins: [{ id: ADMIN_ID_0, name: 'Pepe' }],
        causes: [],
      };
      mockMongoRepository.save.mockImplementation((c) => Promise.resolve(c));
      mockNeo4jRepository.save.mockImplementation((c) => Promise.resolve(c));
      const result = await service.create(validDto);
      expect(result.name).toBe(validDto.name);
    });

    it('should use default empty string if bannerUrl is missing', async () => {
      const dtoWithoutBanner = {
        name: 'No Banner Comm',
        description: 'OK',
        ubi: 'Vigo',
        admins: [{ id: ADMIN_ID_0, name: 'Pepe' }],
        causes: [],
      };
      mockMongoRepository.save.mockImplementation((c) => Promise.resolve(c));
      mockNeo4jRepository.save.mockImplementation((c) => Promise.resolve(c));
      // @ts-ignore
      const result = await service.create(dtoWithoutBanner);
      expect(result.bannerUrl).toBe('');
    });

    it('should rollback if Neo4j fails during create', async () => {
      const validDto = {
        name: 'Rollback Comm',
        description: 'OK',
        ubi: 'Vigo',
        bannerUrl: '',
        admins: [{ id: ADMIN_ID_0, name: 'Pepe' }],
        causes: [],
      };
      mockMongoRepository.save.mockImplementation((c) =>
        Promise.resolve({ ...c, id: 'temp-id' }),
      );
      mockNeo4jRepository.save.mockRejectedValue(new Error('Neo4j Down'));
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      await expect(service.create(validDto)).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(mockMongoRepository.delete).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('should set active to true by default on create', async () => {
      const validDto = {
        name: 'Active Comm',
        description: 'OK',
        ubi: 'Vigo',
        bannerUrl: '',
        admins: [{ id: ADMIN_ID_0, name: 'Pepe' }],
        causes: [],
      };
      mockMongoRepository.save.mockImplementation((c) => Promise.resolve(c));
      mockNeo4jRepository.save.mockImplementation((c) => Promise.resolve(c));
      const result = await service.create(validDto);
      expect(result.active).toBe(true);
    });

    it('should throw BadRequest if Action in Cause is invalid during create', async () => {
      const invalidDto = {
        name: 'Comm',
        description: 'D',
        ubi: 'U',
        bannerUrl: '',
        admins: [{ id: '1', name: 'A' }],
        causes: [
          {
            name: 'C',
            description: 'D',
            ubi: 'U',
            deadline: getFutureDate(),
            actions: [{ name: '' }],
          },
        ],
      };
      // @ts-ignore
      await expect(service.create(invalidDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw NotFoundException when community not found', async () => {
      mockMongoRepository.findById.mockResolvedValue(null);
      await expect(service.findOne(COM_ID)).rejects.toThrow(NotFoundException);
    });

    it('should return a community by id', async () => {
      const community = createTestCommunity(1);
      mockMongoRepository.findById.mockResolvedValue(community);
      const result = await service.findOne(COM_ID);
      expect(result.name).toBe('Comunidad Test');
    });

    it('should return all communities', async () => {
      const community = createTestCommunity(1);
      mockMongoRepository.findAll.mockResolvedValue([community]);
      const result = await service.findAll();
      expect(result.length).toBe(1);
    });
  });

  // 2. UPDATE AND DELETE
  describe('Update and Delete', () => {
    it('should update community name', async () => {
      const community = createTestCommunity(1);
      mockMongoRepository.findById.mockResolvedValue(community);
      mockMongoRepository.save.mockResolvedValue(community);
      await service.update(COM_ID, { name: 'New Name' });
      expect(mockMongoRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          props: expect.objectContaining({ name: 'New Name' }),
        }),
      );
    });

    it('should update bannerUrl when explicitly provided', async () => {
      const community = createTestCommunity(1);
      mockMongoRepository.findById.mockResolvedValue(community);
      mockMongoRepository.save.mockResolvedValue(community);
      await service.update(COM_ID, { bannerUrl: 'http://new.banner.url' });
      expect(mockMongoRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          props: expect.objectContaining({
            bannerUrl: 'http://new.banner.url',
          }),
        }),
      );
    });

    it('should update banner url directly', async () => {
      const community = createTestCommunity(1);
      mockMongoRepository.findById.mockResolvedValue(community);
      mockMongoRepository.save.mockResolvedValue(community);
      await service.updateBannerUrl(COM_ID, 'http://new.banner');
      expect(mockMongoRepository.save).toHaveBeenCalled();
    });

    it('should delete community from both DBs and handle Neo4j error gracefully', async () => {
      const community = createTestCommunity(1);
      mockMongoRepository.findById.mockResolvedValue(community);
      mockNeo4jRepository.delete.mockRejectedValue(new Error('Neo4j Error'));
      mockBannerRepository.remove.mockResolvedValue(true);
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      await service.delete(COM_ID);
      expect(mockMongoRepository.delete).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('should throw NotFoundException when deleting non-existent community', async () => {
      mockMongoRepository.findById.mockResolvedValue(null);
      await expect(service.delete(COM_ID)).rejects.toThrow(NotFoundException);
    });
  });

  // 3. ADMIN CHECKS
  describe('Admin checks', () => {
    it('should check if user is admin', async () => {
      mockMongoRepository.isAdmin.mockResolvedValue(true);
      const result = await service.checkIsAdmin(COM_ID, ADMIN_ID_0);
      expect(result).toBe(true);
    });
  });
});
