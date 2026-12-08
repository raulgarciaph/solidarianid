import { Test, TestingModule } from '@nestjs/testing';
import { AdminController } from './admin.controller';
import { AdminService } from '../services/admin.service';
import { BackendService } from '../services/backend.service';

describe('AdminController', () => {
  let controller: AdminController;
  let adminService: AdminService;
  let backendService: BackendService;

  const createMockRes = () => {
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockImplementation((body) => body),
    } as any;
    return res;
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminController],
      providers: [
        AdminService,
        {
          provide: BackendService,
          useValue: {
            getDashboardData: jest.fn().mockResolvedValue({
              administrators: { total: 5, thisMonth: 2 },
              communities: { total: 3, thisWeek: 1 },
              users: { total: 100, active: 85, today: 15 },
              timestamp: new Date(),
            }),
            getAdministrators: jest.fn().mockResolvedValue([
              {
                id: '1',
                fullName: 'Juan García',
                email: 'juan@example.com',
                phone: '+34 600 123 456',
                createdAt: '2026-01-05',
              },
            ]),
            registerAdministrator: jest.fn().mockResolvedValue({
              success: true,
              data: { id: '1', fullName: 'New Admin' },
            }),
          },
        },
      ],
    }).compile();

    controller = module.get<AdminController>(AdminController);
    adminService = module.get<AdminService>(AdminService);
    backendService = module.get<BackendService>(BackendService);
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  describe('getRegister', () => {
    it('debe retornar datos para el formulario de registro', () => {
      const result = controller.getRegister();
      expect(result).toHaveProperty('title');
      expect(result).toHaveProperty('pageTitle');
      expect(result.title).toContain('Registro');
    });
  });

  describe('registerAdmin', () => {
    it('debe validar un administrador válido', async () => {
      const validData = {
        fullName: 'Juan García López',
        email: 'juan@example.com',
        phone: '+34 600 123 456',
      };

      const result = await controller.registerAdmin(validData, createMockRes());
      expect(result).toHaveProperty('success');
    });

    it('debe rechazar datos inválidos', async () => {
      const invalidData = {
        fullName: 'Juan',
        email: 'invalid-email',
        phone: '123',
      };

      const result = await controller.registerAdmin(
        invalidData,
        createMockRes(),
      );
      expect(result).toHaveProperty('success');
      expect(result.success).toBe(false);
      expect(result).toHaveProperty('errors');
    });
  });

  describe('getDashboard', () => {
    it('debe retornar datos del dashboard', async () => {
      const result = await controller.getDashboard();
      expect(result).toHaveProperty('title');
      expect(result).toHaveProperty('stats');
      expect(result).toHaveProperty('administrators');
      expect(result.title).toContain('Panel');
    });

    it('debe obtener datos desde BackendService', async () => {
      await controller.getDashboard();
      expect(backendService.getDashboardData).toHaveBeenCalled();
      expect(backendService.getAdministrators).toHaveBeenCalled();
    });
  });
});
