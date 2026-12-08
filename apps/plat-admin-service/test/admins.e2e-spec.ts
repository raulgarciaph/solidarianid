import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, HttpStatus, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { expect } from '@jest/globals';
import { AdminsController } from '../src/presentation/admins.controller';
import { AdminsService } from '../src/application/services/admins.service';
import { JwtAuthGuard } from '../src/infrastructure/auth/guards/jwt-auth.guard';

jest.mock('uuid', () => ({
  v4: () => '1234-5678-90ab-cdef',
  validate: () => true,
}));

// MOOCKING

const mockAdminEntity = {
  id: { toString: () => '1234-uuid-mock' },
  email: 'admin@test.com',
  fullName: 'Super Admin',
  phone: '+34600123456',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastConnection: new Date(),
  password: 'hashed_password',
  updateLastConnection: jest.fn(),
};

const mockAdminsService = {
  create: jest.fn().mockResolvedValue(mockAdminEntity),
  findAll: jest.fn().mockResolvedValue([mockAdminEntity]),
  validateAdmin: jest.fn().mockResolvedValue(mockAdminEntity),
  login: jest.fn().mockResolvedValue({
    admin: mockAdminEntity,
    access_token: 'fake-jwt-token',
  }),
  getProfile: jest.fn().mockResolvedValue(mockAdminEntity),
};

const mockJwtAuthGuard = {
  canActivate: (context: any) => {
    const req = context.switchToHttp().getRequest();
    // Simulamos lo que hace Passport: poner el user en la request
    req.user = { id: '1234-uuid-mock', email: 'admin@test.com' };
    return true;
  },
};

describe('AdminsController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [AdminsController],
      providers: [
        {
          provide: AdminsService,
          useValue: mockAdminsService,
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
  // POST /admins/seed
  // ==========================================
  describe('/admins/seed (POST)', () => {
    it('debería crear el primer admin si la lista está vacía (201 Created)', async () => {
      mockAdminsService.findAll.mockResolvedValueOnce([]);

      const createDto = {
        email: 'seed@test.com',
        password: 'Password123!',
        fullName: 'Seed Admin',
        phone: '+34600000000',
      };

      await request(app.getHttpServer())
        .post('/admins/seed')
        .send(createDto)
        .expect(HttpStatus.CREATED)
        .expect((res) => {
          expect(res.body.email).toBe(mockAdminEntity.email);
        });

      expect(mockAdminsService.findAll).toHaveBeenCalled();
      expect(mockAdminsService.create).toHaveBeenCalled();
    });

    it('debería fallar si ya existen administradores (409 Conflict)', async () => {
      // Simulamos que SÍ hay admins
      mockAdminsService.findAll.mockResolvedValueOnce([mockAdminEntity]);

      const createDto = {
        email: 'seed2@test.com',
        password: 'Password123!',
        fullName: 'Seed Admin 2',
        phone: '+34600000000',
      };

      await request(app.getHttpServer())
        .post('/admins/seed')
        .send(createDto)
        .expect(HttpStatus.CONFLICT)
        .expect((res) => {
          expect(res.body.statusCode).toBe(409);
        });
      expect(mockAdminsService.create).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // POST /admins/login
  // ==========================================
  describe('/admins/login (POST)', () => {
    it('debería devolver token y usuario si las credenciales son válidas', () =>
      request(app.getHttpServer())
        .post('/admins/login')
        .send({ email: 'admin@test.com', password: 'pass' })
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body.access_token).toBe('fake-jwt-token');
          expect(res.body.user).toBeDefined();
          expect(res.body.user.email).toBe(mockAdminEntity.email);
        }));
  });

  // ==========================================
  // GET /admins
  // ==========================================
  describe('/admins (GET)', () => {
    it('debería listar administradores (usando MockGuard)', () =>
      request(app.getHttpServer())
        .get('/admins')
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body[0].fullName).toBe(mockAdminEntity.fullName);
        }));
  });

  // ==========================================
  // GET /admins/profile
  // ==========================================
  describe('/admins/profile (GET)', () => {
    it('debería devolver el perfil del usuario autenticado', () =>
      request(app.getHttpServer())
        .get('/admins/profile')
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body.id).toBeDefined();
          expect(mockAdminsService.getProfile).toHaveBeenCalledWith(
            '1234-uuid-mock',
          );
        }));
  });
});
