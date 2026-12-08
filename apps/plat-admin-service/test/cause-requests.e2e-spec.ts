import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, HttpStatus, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { expect } from '@jest/globals';
import { CauseRequestController } from '../src/presentation/cause-request.controller';
import { CauseRequestService } from '../src/application/services/cause-request.service';
import { KafkaService } from '../src/application/services/kafka.service';
import { JwtAuthGuard } from '../src/infrastructure/auth/guards/jwt-auth.guard';
// O donde tengas el Enum de Status
const VALID_REQUEST_ID = '550e8400-e29b-41d4-a716-446655440000';
const VALID_ADMIN_ID = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';

jest.mock('uuid', () => ({
  v4: () => '1234-5678-90ab-cdef',
  validate: () => true,
}));

// -------------------------------------------------------------------------
// MOCKING
// -------------------------------------------------------------------------

const mockAdminEntity = {
  id: { toString: () => VALID_ADMIN_ID },
  fullName: 'Super Admin',
  email: 'admin@test.com',
};

const mockCauseRequestEntity = {
  id: { toString: () => VALID_REQUEST_ID },
  name: 'Salvar los Bosques',
  description: 'Reforestación zona norte',
  requesterId: 'user-1',
  requesterName: 'Eco User',
  status: 'PENDING',
  createdAt: new Date(),
  updatedAt: new Date(),
  get requesterEmail() {
    return 'eco@test.com';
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
  get objectives() {
    return ['Plantar 100 árboles'];
  },
  get ods() {
    return ['13', '15'];
  },
  get deadline() {
    return new Date();
  },
  get location() {
    return 'Norte';
  },
};

const mockCauseRequestService = {
  findAll: jest.fn().mockResolvedValue([mockCauseRequestEntity]),
  approveRequest: jest.fn().mockResolvedValue(mockCauseRequestEntity),
  rejectRequest: jest.fn().mockResolvedValue(undefined),
};

const mockKafkaService = {
  emitCauseApproved: jest.fn().mockResolvedValue(undefined),
  emitCauseRejected: jest.fn().mockResolvedValue(undefined),
};

const mockJwtAuthGuard = {
  canActivate: (context: any) => {
    const req = context.switchToHttp().getRequest();
    req.user = mockAdminEntity;
    return true;
  },
};

describe('CauseRequestController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [CauseRequestController],
      providers: [
        {
          provide: CauseRequestService,
          useValue: mockCauseRequestService,
        },
        {
          provide: KafkaService,
          useValue: mockKafkaService,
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
  // GET /cause-requests
  // ==========================================
  describe('/cause-requests (GET)', () => {
    it('debería listar todas las peticiones (200 OK)', () =>
      request(app.getHttpServer())
        .get('/cause-requests')
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body[0].name).toBe(mockCauseRequestEntity.name);
          expect(mockCauseRequestService.findAll).toHaveBeenCalled();
        }));
  });

  // ==========================================
  // PATCH /approve
  // ==========================================
  describe('/cause-requests/:id/approve (PATCH)', () => {
    it('debería aprobar una solicitud correctamente (200 OK)', async () => {
      const requestId = VALID_REQUEST_ID;
      const communityId = '123e4567-e89b-12d3-a456-426614174000';

      await request(app.getHttpServer())
        .patch(`/cause-requests/${requestId}/approve`)
        .send({ communityId })
        .expect(HttpStatus.OK);

      expect(mockCauseRequestService.approveRequest).toHaveBeenCalledWith(
        requestId,
        mockAdminEntity,
      );
    });

    it('debería fallar si el ID no es un UUID válido (400 Bad Request)', () =>
      request(app.getHttpServer())
        .patch('/cause-requests/id-invalido-123/approve')
        .expect(HttpStatus.BAD_REQUEST));
  });

  // ==========================================
  // PATCH /reject
  // ==========================================
  describe('/cause-requests/:id/reject (PATCH)', () => {
    it('debería rechazar una solicitud con razón válida (200 OK)', async () => {
      const requestId = VALID_REQUEST_ID;
      const rejectDto = {
        reason: 'Falta documentación de impacto ambiental',
      };

      await request(app.getHttpServer())
        .patch(`/cause-requests/${requestId}/reject`)
        .send(rejectDto)
        .expect(HttpStatus.OK);

      expect(mockCauseRequestService.rejectRequest).toHaveBeenCalledWith(
        requestId,
        mockAdminEntity,
        rejectDto.reason,
      );
    });

    it('debería fallar si no se envía la razón en el body (400 Bad Request)', () => {
      const requestId = VALID_REQUEST_ID;
      return request(app.getHttpServer())
        .patch(`/cause-requests/${requestId}/reject`)
        .send({})
        .expect(HttpStatus.BAD_REQUEST);
    });
  });
});
