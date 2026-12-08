/// <reference types="jest" />

import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { of, throwError } from 'rxjs';
import { BackendService } from './backend.service';

describe('BackendService', () => {
  let service: BackendService;
  const mockHttpService = {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
  } as unknown as HttpService;

  beforeAll(() => {
    process.env.COMMUNITY_SERVICE_URL = 'http://community-service.test';
    process.env.ADMIN_SERVICE_URL = 'http://admin-service.test';
    process.env.USER_SERVICE_URL = 'http://user-service.test';
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          envFilePath: '.env.development',
        }),
      ],
      providers: [
        BackendService,
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
      ],
    }).compile();

    service = module.get<BackendService>(BackendService);

    jest.clearAllMocks();

    mockHttpService.get = jest.fn((url: string) => {
      if (url.includes('/admins')) {
        return of({
          data: [{ id: 1, createdAt: new Date().toISOString() }],
        });
      }
      if (url.includes('/communities/stats')) {
        return of({
          data: { total: 5, thisWeek: 2, byRegion: { eu: 3, us: 2 } },
        });
      }
      if (url.includes('/communities')) {
        return of({ data: [{ id: 'c1', name: 'Test Community' }] });
      }
      if (url.includes('/users/stats')) {
        return of({
          data: {
            total: 10,
            active: 6,
            today: 1,
            byType: { admin: 2, member: 8 },
            growth: { month: 5 },
            thisMonth: 3,
            registrationsByMonth: [],
          },
        });
      }
      if (url.includes('/users')) {
        return of({ data: [{ id: 'u1', name: 'User 1' }] });
      }
      return of({ data: [] });
    }) as unknown as HttpService['get'];

    mockHttpService.post = jest.fn(() =>
      of({ data: { id: 'admin-1' } }),
    ) as unknown as HttpService['post'];
    mockHttpService.patch = jest.fn(() =>
      of({ data: { success: true } }),
    ) as unknown as HttpService['patch'];
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('Métodos de obtención de datos', () => {
    it('getAdministrators debe retornar array', async () => {
      // Mock de la respuesta
      const result: unknown = await service.getAdministrators();
      expect(Array.isArray(result)).toBe(true);
    });

    it('getAdminStats debe retornar objeto con propiedades esperadas', async () => {
      const result = await service.getAdminStats();
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('thisMonth');
    });

    it('getCommunities debe retornar array', async () => {
      const result: unknown = await service.getCommunities();
      expect(Array.isArray(result)).toBe(true);
    });

    it('getCommunityStats debe retornar objeto', async () => {
      const result: unknown = await service.getCommunityStats();
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('thisWeek');
      expect(result).toHaveProperty('byRegion');
    });

    it('getUsers debe retornar array', async () => {
      const result: unknown = await service.getUsers();
      expect(Array.isArray(result)).toBe(true);
    });

    it('getUserStats debe retornar objeto con stats', async () => {
      const result: unknown = await service.getUserStats();
      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('active');
      expect(result).toHaveProperty('today');
      expect(result).toHaveProperty('byType');
      expect(result).toHaveProperty('growth');
    });
  });

  describe('getDashboardData', () => {
    it('debe retornar datos agregados de todos los servicios', async () => {
      const result = await service.getDashboardData();
      expect(result).toHaveProperty('administrators');
      expect(result).toHaveProperty('communities');
      expect(result).toHaveProperty('users');
      expect(result).toHaveProperty('timestamp');
    });

    it('debe retornar timestamp válido', async () => {
      const result = await service.getDashboardData();
      expect(result.timestamp).toBeInstanceOf(Date);
    });
  });

  describe('registerAdministrator', () => {
    it('debe retornar objeto con propiedades esperadas', async () => {
      const adminData = {
        fullName: 'Test Admin',
        email: 'test@example.com',
        phone: '+34 600 123 456',
      };

      const result = await service.registerAdministrator(adminData);
      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('data', expect.anything());
    });
  });

  describe('Manejo de errores', () => {
    it('getAdministrators debe retornar array vacío en caso de error', async () => {
      mockHttpService.get = jest.fn(() => throwError(() => new Error('Error')));
      const result: unknown = await service.getAdministrators();
      // Aunque haya error, debe retornar un valor por defecto
      expect(Array.isArray(result)).toBe(true);
    });

    it('getAdminStats debe retornar objeto por defecto en caso de error', async () => {
      mockHttpService.get = jest.fn(() => throwError(() => new Error('Error')));
      const result = await service.getAdminStats();
      expect(result).toEqual({ total: 0, thisMonth: 0 });
    });
  });
});
