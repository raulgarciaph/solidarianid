import { Test, TestingModule } from '@nestjs/testing';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  let service: AdminService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AdminService],
    }).compile();

    service = module.get<AdminService>(AdminService);
  });

  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('validateEmail', () => {
    it('debe validar un email válido', () => {
      expect(service.validateEmail('test@example.com')).toBe(true);
    });

    it('debe rechazar un email sin @', () => {
      expect(service.validateEmail('testexample.com')).toBe(false);
    });

    it('debe rechazar un email sin dominio', () => {
      expect(service.validateEmail('test@')).toBe(false);
    });

    it('debe rechazar un email vacío', () => {
      expect(service.validateEmail('')).toBe(false);
    });

    it('debe rechazar un email con espacios', () => {
      expect(service.validateEmail('test @example.com')).toBe(false);
    });
  });

  describe('validatePhone', () => {
    it('debe validar un teléfono válido', () => {
      expect(service.validatePhone('+34 600 123 456')).toBe(true);
    });

    it('debe validar un teléfono sin espacios', () => {
      expect(service.validatePhone('600123456')).toBe(true);
    });

    it('debe validar un teléfono con guiones', () => {
      expect(service.validatePhone('600-123-456')).toBe(true);
    });

    it('debe rechazar un teléfono muy corto', () => {
      expect(service.validatePhone('123456')).toBe(false);
    });

    it('debe rechazar un teléfono vacío', () => {
      expect(service.validatePhone('')).toBe(false);
    });

    it('debe rechazar un teléfono con letras', () => {
      expect(service.validatePhone('abc 600 123 456')).toBe(false);
    });
  });

  describe('validateFullName', () => {
    it('debe validar un nombre completo válido', () => {
      expect(service.validateFullName('Juan García')).toBe(true);
    });

    it('debe validar un nombre con múltiples apellidos', () => {
      expect(service.validateFullName('Juan García López')).toBe(true);
    });

    it('debe rechazar solo un nombre', () => {
      expect(service.validateFullName('Juan')).toBe(false);
    });

    it('debe rechazar nombre vacío', () => {
      expect(service.validateFullName('')).toBe(false);
    });

    it('debe rechazar nombre muy corto', () => {
      expect(service.validateFullName('A B')).toBe(false);
    });

    it('debe ignorar espacios en blanco extra', () => {
      expect(service.validateFullName('  Juan   García  ')).toBe(true);
    });
  });

  describe('validateAdmin', () => {
    const validAdmin = {
      fullName: 'Juan García López',
      email: 'juan@example.com',
      phone: '+34 600 123 456',
    };

    it('debe validar un administrador válido', () => {
      const result = service.validateAdmin(validAdmin);
      expect(result.valid).toBe(true);
      expect(result.errors).toEqual({});
    });

    it('debe detectar nombre inválido', () => {
      const result = service.validateAdmin({
        ...validAdmin,
        fullName: 'Juan',
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toHaveProperty('fullName');
    });

    it('debe detectar email inválido', () => {
      const result = service.validateAdmin({
        ...validAdmin,
        email: 'juan-example.com',
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toHaveProperty('email');
    });

    it('debe detectar teléfono inválido', () => {
      const result = service.validateAdmin({
        ...validAdmin,
        phone: '123',
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toHaveProperty('phone');
    });

    it('debe detectar múltiples errores', () => {
      const result = service.validateAdmin({
        fullName: 'A',
        email: 'invalid',
        phone: '12',
      });
      expect(result.valid).toBe(false);
      expect(Object.keys(result.errors).length).toBe(3);
    });
  });
});
