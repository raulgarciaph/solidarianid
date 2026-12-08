import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { MembersService } from './members.service';
import { CommunityFeatureService } from './community-feature.service';
import { Community } from '../../domain/entities/community.model';
import { Admin } from '../../domain/entities/admin.model';
import { UniqueEntityID } from '@app/shared';
import { Cause } from '../../domain/entities/cause.model';
import { Action } from '../../domain/entities/action.model';
import { ActionType, CauseStatus } from '../../domain/entities/enums';
import { User } from '../../domain/entities/user.model';

const COM_ID = '98064436-1130-47d0-928d-d558117d8424';
const ADMIN_ID_0 = '550e8400-e29b-41d4-a716-446655440000';
const ADMIN_ID_1 = '660e8400-e29b-41d4-a716-446655440001';
const USER_ID = '123e4567-e89b-12d3-a456-426614174000';

const getFutureDate = (daysAhead = 30) => {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return date;
};

const mockMongoRepository = {
  save: jest.fn(),
  findById: jest.fn(),
  removeUserFromAllCommunities: jest.fn(),
};

const mockNeo4jRepository = {
  save: jest.fn(),
  addAdminRelationship: jest.fn(),
  removeAdminRelationship: jest.fn(),
  removeUserFromAllCommunities: jest.fn(),
};

const mockCommunityFeatureService = {
  findCommunity: jest.fn(),
  saveAndSync: jest.fn(),
};

describe('MembersService', () => {
  let service: MembersService;

  const createTestCommunity = (
    adminsCount: number,
    initialMembers: any[] = [],
  ) => {
    const admins: Admin[] = [];
    if (adminsCount > 0)
      admins.push(Admin.create({ id: ADMIN_ID_0, name: 'Admin 1' }).value);
    if (adminsCount > 1)
      admins.push(Admin.create({ id: ADMIN_ID_1, name: 'Admin 2' }).value);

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
      UniqueEntityID.create('123e4567-e89b-12d3-a456-426614174002'),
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
      UniqueEntityID.create('123e4567-e89b-12d3-a456-426614174001'),
    ).value;

    return Community.create(
      {
        name: 'Comunidad Test',
        description: 'Descripción válida',
        ubi: 'Madrid',
        creationYear: new Date(),
        active: true,
        bannerUrl: '',
        admins,
        causes: [testCause],
        members: initialMembers,
      },
      UniqueEntityID.create(COM_ID),
    ).value;
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MembersService,
        { provide: 'NEO4J_REPO', useValue: mockNeo4jRepository },
        { provide: 'MONGO_REPO', useValue: mockMongoRepository },
        {
          provide: CommunityFeatureService,
          useValue: mockCommunityFeatureService,
        },
      ],
    }).compile();

    service = module.get<MembersService>(MembersService);
  });

  // 1. ADMIN MANAGEMENT
  describe('Admin Management', () => {
    it('should successfully remove an admin if there are more than 1', async () => {
      const community = createTestCommunity(2);
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      mockMongoRepository.save.mockResolvedValue(community);
      await service.removeAdmin(COM_ID, ADMIN_ID_1);
      expect(mockMongoRepository.save).toHaveBeenCalledTimes(1);
    });

    it('should throw BadRequestException when removing the last admin', async () => {
      const community = createTestCommunity(1);
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      await expect(service.removeAdmin(COM_ID, ADMIN_ID_0)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should add an admin correctly', async () => {
      const community = createTestCommunity(1);
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      mockMongoRepository.save.mockResolvedValue(community);
      await service.addAdmin(COM_ID, { id: 'new-admin-id', name: 'New Admin' });
      expect(mockNeo4jRepository.addAdminRelationship).toHaveBeenCalledWith(
        COM_ID,
        'new-admin-id',
      );
    });

    it('should throw BadRequest if Admin creation fails (invalid name)', async () => {
      const community = createTestCommunity(1);
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      await expect(
        service.addAdmin(COM_ID, { id: 'id', name: '' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should handle Neo4j error when adding admin relationship', async () => {
      const community = createTestCommunity(1);
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      mockMongoRepository.save.mockResolvedValue(community);
      mockNeo4jRepository.addAdminRelationship.mockRejectedValue(
        new Error('Neo4j Error'),
      );
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      await service.addAdmin(COM_ID, { id: 'new-admin-id', name: 'New Admin' });
      expect(consoleSpy).toHaveBeenCalledWith(
        'Neo4j sync error (addAdmin):',
        expect.any(Error),
      );
      consoleSpy.mockRestore();
    });

    it('should handle Neo4j error when removing admin', async () => {
      const community = createTestCommunity(2);
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      mockMongoRepository.save.mockResolvedValue(community);
      mockNeo4jRepository.removeAdminRelationship.mockRejectedValue(
        new Error('Neo4j Error'),
      );
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      await service.removeAdmin(COM_ID, ADMIN_ID_1);
      expect(consoleSpy).toHaveBeenCalledWith(
        'Neo4j sync error (removeAdmin):',
        expect.any(Error),
      );
      consoleSpy.mockRestore();
    });
  });

  // 2. MEMBER MANAGEMENT
  describe('Member Management', () => {
    it('should add member', async () => {
      const community = createTestCommunity(1);
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      mockCommunityFeatureService.saveAndSync.mockResolvedValue(community);
      await service.addMember(COM_ID, { id: USER_ID, name: 'User' });
      expect(mockCommunityFeatureService.saveAndSync).toHaveBeenCalled();
    });

    it('should fail adding member with invalid data', async () => {
      const community = createTestCommunity(1);
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      await expect(
        service.addMember(COM_ID, { id: '', name: '' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should remove member', async () => {
      // Community must contain the member to be removed
      const community = createTestCommunity(1);
      const userOrError = User.create({ id: USER_ID, name: 'User To Remove' });
      if (!userOrError.value)
        throw new Error('User creation failed in test setup');
      community.addMember(userOrError.value);
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      mockCommunityFeatureService.saveAndSync.mockResolvedValue(community);
      await service.removeMember(COM_ID, USER_ID);
      expect(mockCommunityFeatureService.saveAndSync).toHaveBeenCalled();
    });

    it('should get members of a community', async () => {
      const community = createTestCommunity(1);
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      const result = await service.getMembers(COM_ID);
      expect(Array.isArray(result)).toBe(true);
    });
  });

  // 3. SYSTEM
  describe('System - handleUserDeleted', () => {
    it('should clean up user from Neo4j and Mongo', async () => {
      mockNeo4jRepository.removeUserFromAllCommunities.mockResolvedValue(
        undefined,
      );
      mockMongoRepository.removeUserFromAllCommunities.mockResolvedValue(
        undefined,
      );
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      await service.handleUserDeleted(USER_ID);
      expect(
        mockMongoRepository.removeUserFromAllCommunities,
      ).toHaveBeenCalledWith(USER_ID);
      consoleSpy.mockRestore();
    });

    it('should handle Neo4j error gracefully during user deletion', async () => {
      mockNeo4jRepository.removeUserFromAllCommunities.mockRejectedValue(
        new Error('Neo4j fail'),
      );
      mockMongoRepository.removeUserFromAllCommunities.mockResolvedValue(
        undefined,
      );
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      await service.handleUserDeleted(USER_ID);
      expect(
        mockMongoRepository.removeUserFromAllCommunities,
      ).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });
});
