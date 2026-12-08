import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CausesService } from './causes.service';
import { CommunityFeatureService } from './community-feature.service';
import { Community } from '../../domain/entities/community.model';
import { Admin } from '../../domain/entities/admin.model';
import { UniqueEntityID } from '@app/shared';
import { Cause } from '../../domain/entities/cause.model';
import { Action } from '../../domain/entities/action.model';
import { ActionType, CauseStatus } from '../../domain/entities/enums';

const COM_ID = '98064436-1130-47d0-928d-d558117d8424';
const ADMIN_ID_0 = '550e8400-e29b-41d4-a716-446655440000';
const USER_ID = '123e4567-e89b-12d3-a456-426614174000';
const CAUSE_ID = '123e4567-e89b-12d3-a456-426614174001';
const CAUSE_ID_2 = '123e4567-e89b-12d3-a456-426614174999';
const ACTION_ID = '123e4567-e89b-12d3-a456-426614174002';

const getFutureDate = (daysAhead = 30) => {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return date;
};

const mockCommunityFeatureService = {
  findCommunity: jest.fn(),
  saveAndSync: jest.fn(),
};

describe('CausesService', () => {
  let service: CausesService;

  const createTestCommunity = () => {
    const admin = Admin.create({ id: ADMIN_ID_0, name: 'Admin 1' }).value;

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
        bannerUrl: '',
        admins: [admin],
        causes: [testCause, testCause2],
        members: [],
      },
      UniqueEntityID.create(COM_ID),
    ).value;
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CausesService,
        {
          provide: CommunityFeatureService,
          useValue: mockCommunityFeatureService,
        },
      ],
    }).compile();

    service = module.get<CausesService>(CausesService);
  });

  // 1. CAUSES
  describe('Causes Management', () => {
    it('should add a new cause', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      mockCommunityFeatureService.saveAndSync.mockResolvedValue(community);
      await service.addCause(COM_ID, {
        name: 'Nueva Causa',
        description: 'D',
        ubi: 'U',
        deadline: getFutureDate(),
        objectives: [],
        ods: [],
        actions: [],
      });
      expect(mockCommunityFeatureService.saveAndSync).toHaveBeenCalled();
    });

    it('should fail adding cause with invalid data', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      await expect(
        service.addCause(COM_ID, {
          name: '',
          description: '',
          ubi: '',
          deadline: getFutureDate(),
          objectives: [],
          ods: [],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should remove a cause', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      mockCommunityFeatureService.saveAndSync.mockResolvedValue(community);
      await service.removeCause(COM_ID, CAUSE_ID);
      expect(mockCommunityFeatureService.saveAndSync).toHaveBeenCalled();
    });

    it('should get causes from community', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      const causes = await service.getCauses(COM_ID);
      expect(causes.length).toBe(2);
    });

    it('should get a specific cause', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      const cause = await service.getCause(COM_ID, CAUSE_ID);
      expect(cause.name).toBe('Causa 1');
    });

    it('should throw NotFoundException for non-existent cause', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      await expect(service.getCause(COM_ID, 'fake-cause')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // 2. ACTIONS
  describe('Actions Management', () => {
    it('should add an action to a cause', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      mockCommunityFeatureService.saveAndSync.mockResolvedValue(community);
      await service.addAction(COM_ID, CAUSE_ID, {
        name: 'New Action',
        description: 'D',
        ubi: 'U',
        type: ActionType.OTHER,
        startDate: new Date(),
        endDate: new Date(),
      });
      expect(mockCommunityFeatureService.saveAndSync).toHaveBeenCalled();
    });

    it('should fail if action data is invalid', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      await expect(
        service.addAction(COM_ID, CAUSE_ID, {
          name: '',
          description: '',
          ubi: '',
          type: ActionType.OTHER,
          startDate: new Date(),
          endDate: new Date(),
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should remove an action from a cause', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      mockCommunityFeatureService.saveAndSync.mockResolvedValue(community);
      await service.removeAction(COM_ID, CAUSE_ID, ACTION_ID);
      expect(mockCommunityFeatureService.saveAndSync).toHaveBeenCalled();
    });

    it('should get actions from a cause', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      const actions = await service.getActions(COM_ID, CAUSE_ID);
      expect(actions.length).toBeGreaterThan(0);
    });

    it('should throw NotFoundException when getActions on non-existent cause', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      await expect(service.getActions(COM_ID, 'fake-cause')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw when removing action from non-existent cause', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      await expect(
        service.removeAction(COM_ID, 'fake-cause', ACTION_ID),
      ).rejects.toThrow();
    });

    it('should removeActionGlobal searching across all causes', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      mockCommunityFeatureService.saveAndSync.mockResolvedValue(community);
      await service.removeActionGlobal(COM_ID, ACTION_ID);
      expect(mockCommunityFeatureService.saveAndSync).toHaveBeenCalled();
    });

    it('should throw NotFoundException in removeActionGlobal when action not in any cause', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      await expect(
        service.removeActionGlobal(COM_ID, 'fake-action'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // 3. PARTICIPANTS
  describe('Participants Management', () => {
    it('should add participant to action', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      mockCommunityFeatureService.saveAndSync.mockResolvedValue(community);
      await service.addParticipant(COM_ID, CAUSE_ID, ACTION_ID, {
        id: USER_ID,
        name: 'Volunteer',
      });
      expect(mockCommunityFeatureService.saveAndSync).toHaveBeenCalled();
    });

    it('should throw NotFoundException when cause not found for participant', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      await expect(
        service.addParticipant(COM_ID, 'fake-cause-id', ACTION_ID, {
          id: USER_ID,
          name: 'V',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when action not found for participant', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      await expect(
        service.addParticipant(COM_ID, CAUSE_ID, 'fake-action-id', {
          id: USER_ID,
          name: 'V',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should get participants of an action', async () => {
      const community = createTestCommunity();
      mockCommunityFeatureService.findCommunity.mockResolvedValue(community);
      const result = await service.getParticipants(COM_ID, CAUSE_ID, ACTION_ID);
      expect(Array.isArray(result)).toBe(true);
    });
  });
});
