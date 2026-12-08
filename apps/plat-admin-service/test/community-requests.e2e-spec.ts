import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, HttpStatus, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { expect } from '@jest/globals';
import { CommunityRequestController } from '../src/presentation/community-request.controller';
import { CommunityRequestService } from '../src/application/services/community-request.service';
import { KafkaService } from '../src/application/services/kafka.service';
import { JwtAuthGuard } from '../src/infrastructure/auth/guards/jwt-auth.guard';
import { RequestStatus } from '../src/domain/aggregates/community-request';

const VALID_REQUEST_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const VALID_ADMIN_ID = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';

jest.mock('uuid', () => ({
  v4: () => '1234-5678-90ab-cdef',
  validate: () => true,
}));

const mockAdminEntity = {
  id: { toString: () => VALID_ADMIN_ID },
  fullName: 'Super Admin',
  email: 'admin@test.com',
};

const mockRequestEntity = {
  id: { toString: () => VALID_REQUEST_ID },
  name: 'Comunidad Tech',
  description: 'Developers',
  requesterId: 'user-1',
  requesterName: 'User One',
  status: RequestStatus.PENDING,
  createdAt: new Date(),
  updatedAt: new Date(),
  get requesterEmail() {
    return 'user@test.com';
  },
  get reviewerId() {
    return null;
  },
  get reviewerName() {
    return null;
  },
  get rejectionReason() {
    return null;
  },
};

const mockCommunityRequestService = {
  findAll: jest.fn().mockResolvedValue([mockRequestEntity]),
  approveRequest: jest.fn().mockResolvedValue({
    ...mockRequestEntity,
    status: RequestStatus.APPROVED,
    name: 'Comunidad Tech',
  }),
  rejectRequest: jest.fn().mockResolvedValue(undefined),
};

const mockCommunityKafkaService = {
  emitCommunityApproved: jest.fn().mockResolvedValue(undefined),
};

const mockJwtAuthGuard = {
  canActivate: (context: any) => {
    const req = context.switchToHttp().getRequest();
    req.user = mockAdminEntity;
    return true;
  },
};

describe('CommunityRequestController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [CommunityRequestController],
      providers: [
        {
          provide: CommunityRequestService,
          useValue: mockCommunityRequestService,
        },
        {
          provide: KafkaService,
          useValue: mockCommunityKafkaService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(mockJwtAuthGuard)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ==========================================
  // GET /community-requests
  // ==========================================
  describe('/community-requests (GET)', () => {
    it('debería listar todas las solicitudes (200 OK)', () =>
      request(app.getHttpServer())
        .get('/community-requests')
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body[0].name).toBe(mockRequestEntity.name);
        }));
  });

  // ==========================================
  // PATCH /approve
  // ==========================================
  describe('/community-requests/:id/approve (PATCH)', () => {
    it('debería aprobar una solicitud y emitir evento Kafka (200 OK)', async () => {
      const requestId = VALID_REQUEST_ID;

      await request(app.getHttpServer())
        .patch(`/community-requests/${requestId}/approve`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body.message).toContain('Solicitud aprobada');
        });

      expect(mockCommunityRequestService.approveRequest).toHaveBeenCalledWith(
        requestId,
        mockAdminEntity,
      );
      expect(
        mockCommunityKafkaService.emitCommunityApproved,
      ).toHaveBeenCalled();
    });

    it('debería fallar si el ID no es un UUID válido (400 Bad Request)', () =>
      request(app.getHttpServer())
        .patch('/community-requests/esto-no-es-un-uuid/approve')
        .expect(HttpStatus.BAD_REQUEST));
  });

  // ==========================================
  // PATCH /reject
  // ==========================================
  describe('/community-requests/:id/reject (PATCH)', () => {
    it('debería rechazar una solicitud con razón válida (200 OK)', async () => {
      const requestId = VALID_REQUEST_ID;
      const rejectDto = {
        reason: 'No cumple con las normas',
      };

      await request(app.getHttpServer())
        .patch(`/community-requests/${requestId}/reject`)
        .send(rejectDto)
        .expect(HttpStatus.OK);

      expect(mockCommunityRequestService.rejectRequest).toHaveBeenCalledWith(
        requestId,
        mockAdminEntity,
        rejectDto.reason,
      );
    });

    it('debería fallar si no se envía la razón (400 Bad Request)', () => {
      const requestId = VALID_REQUEST_ID;
      return request(app.getHttpServer())
        .patch(`/community-requests/${requestId}/reject`)
        .send({})
        .expect(HttpStatus.BAD_REQUEST);
    });
  });
});
