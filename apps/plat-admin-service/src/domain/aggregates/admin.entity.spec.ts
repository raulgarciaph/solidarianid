import { Admin } from './admin';
import { Email } from '../value-objects/email.vo';
import { Password } from '../value-objects/password.vo';
import { Phone } from '../value-objects/phone.vo';
import { UniqueEntityID } from '@app/shared';

jest.mock('uuid', () => ({
  v4: () => '1234-5678-90ab-cdef',
  validate: () => true,
}));

describe('Admin Aggregate', () => {
  let validEmail: Email;
  let validPassword: Password;
  let validPhone: Phone;
  const validFullName = 'Juan Perez';

  beforeAll(() => {
    // Instancia y extrae el email
    const emailResult = Email.create('test@example.com');
    if (emailResult.isLeft()) {
      throw new Error(
        `Test setup failed (Email): ${emailResult.value.errorMessage}`,
      );
    }
    validEmail = emailResult.value;

    // Instancia y extrae el password
    const passwordResult = Password.create('123456');
    if (passwordResult.isLeft()) {
      throw new Error(
        `Test setup failed (Password): ${passwordResult.value.errorMessage}`,
      );
    }
    validPassword = passwordResult.value;

    // Instancia y extrae el teléfono
    const phoneResult = Phone.create('+34600123456');
    if (phoneResult.isLeft()) {
      throw new Error(
        `Test setup failed (Phone): ${phoneResult.value.errorMessage}`,
      );
    }
    validPhone = phoneResult.value;
  });
  describe('Black Box: Comportamiento y Reglas de Negocio', () => {
    it('debería crear una instancia válida de Admin usando el método de fábrica "create"', () => {
      const props = {
        email: validEmail,
        password: validPassword,
        fullName: validFullName,
        phone: validPhone,
      };

      const admin = Admin.create(props);

      expect(admin).toBeInstanceOf(Admin);
      expect(admin.email).toBe('test@example.com');
      expect(admin.fullName).toBe(validFullName);
    });

    it('debería asignar valores por defecto correctos al crear un nuevo Admin', () => {
      const admin = Admin.create({
        email: validEmail,
        password: validPassword,
        fullName: validFullName,
        phone: validPhone,
      });

      expect(admin.isActive).toBe(true);
      expect(admin.lastConnection).toBeNull();
      expect(admin.createdAt).toBeInstanceOf(Date);
      expect(admin.updatedAt).toBeInstanceOf(Date);
    });

    it('debería actualizar la fecha de última conexión (updateLastConnection)', () => {
      const admin = Admin.create({
        email: validEmail,
        password: validPassword,
        fullName: validFullName,
        phone: validPhone,
      });

      expect(admin.lastConnection).toBeNull();

      admin.updateLastConnection();

      expect(admin.lastConnection).not.toBeNull();
      expect(admin.lastConnection).toBeInstanceOf(Date);
    });
  });
  describe('White Box: Estructura Interna y Restauración', () => {
    it('debería reconstruir (restore) un Admin existente sin alterar sus fechas ni estado', () => {
      const oldDate = new Date('2020-01-01');
      const customId = UniqueEntityID.generate();

      const dbProps = {
        email: validEmail,
        password: validPassword,
        fullName: validFullName,
        phone: validPhone,
        isActive: false,
        createdAt: oldDate,
        updatedAt: oldDate,
        lastConnection: oldDate,
      };

      const restoredAdmin = Admin.restore(dbProps, customId);
      expect(restoredAdmin.isActive).toBe(false);
      expect(restoredAdmin.createdAt).toEqual(oldDate);
      expect(restoredAdmin.lastConnection).toEqual(oldDate);
    });

    it('debería exponer los valores primitivos a través de los getters', () => {
      const admin = Admin.create({
        email: validEmail,
        password: validPassword,
        fullName: validFullName,
        phone: validPhone,
      });

      expect(typeof admin.email).toBe('string');
      expect(admin.email).toBe(validEmail.value);

      expect(typeof admin.phone).toBe('string');
      expect(admin.phone).toBe(validPhone.value);
    });

    it('debería tener un ID definido', () => {
      const admin = Admin.create({
        email: validEmail,
        password: validPassword,
        fullName: 'Admin Test',
        phone: validPhone,
      });

      expect(admin.id).toBeDefined();
    });

    it('debería devolver el teléfono formateado (sin espacios) integrando la lógica del VO Phone', () => {
      const spacedPhoneResult = Phone.create('+34 600 123 456');

      if (spacedPhoneResult.isLeft()) {
        throw new Error('Test setup failed: Invalid phone in test');
      }

      const spacedPhone = spacedPhoneResult.value;

      const admin = Admin.create({
        email: validEmail,
        password: validPassword,
        fullName: validFullName,
        phone: spacedPhone,
      });
      expect(admin.phone).toBe('+34 600 123 456');
    });

    it('debería permitir crear un Admin con un ID específico (override del ID generado)', () => {
      const specificId = UniqueEntityID.create(
        '99999999-9999-4999-8999-999999999999',
      );

      const admin = Admin.create(
        {
          email: validEmail,
          password: validPassword,
          fullName: validFullName,
          phone: validPhone,
        },
        specificId,
      );

      expect(admin.id.toString()).toBe('99999999-9999-4999-8999-999999999999');
    });

    it('debería almacenar y devolver la contraseña correctamente', () => {
      const rawPassword = 'super-secret-password';

      const passwordResult = Password.create(rawPassword);

      const passwordVO = passwordResult.value as Password;

      const admin = Admin.create({
        email: validEmail,
        password: passwordVO,
        fullName: validFullName,
        phone: validPhone,
      });

      expect(admin.password).toBe(rawPassword);
    });
  });
});
