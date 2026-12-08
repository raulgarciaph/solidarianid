import {
  CommunityRequest,
  CommunityRequestProps,
  RequestStatus,
} from './community-request';
import { Email } from '../value-objects/email.vo';
import { UniqueEntityID } from '@app/shared';
import { ConflictError } from '@app/shared';

jest.mock('uuid', () => ({
  v4: () => '1234-5678-90ab-cdef',
  validate: () => true,
}));

describe('CommunityRequest Aggregate', () => {
  let validEmail: Email;
  const requesterId = 'user-comm-123';
  const requesterName = 'Lider Comunitario';

  beforeAll(() => {
    // Instancia y extrae el email
    const emailResult = Email.create('community@example.com');
    if (emailResult.isLeft()) {
      throw new Error(
        `Test setup failed (Email): ${emailResult.value.errorMessage}`,
      );
    }
    validEmail = emailResult.value;
  });

  const createBasicRequest = () =>
    CommunityRequest.create({
      name: 'Nueva Comunidad de Tech',
      description: 'Grupo para aprender programación',
      requesterId,
      requesterName,
      requesterEmail: validEmail,
    });
  describe('Black Box: Comportamiento y Reglas de Negocio', () => {
    it('debería crear una CommunityRequest válida con estado inicial PENDING', () => {
      const request = createBasicRequest();

      expect(request).toBeInstanceOf(CommunityRequest);
      expect(request.status).toBe(RequestStatus.PENDING);
      expect(request.createdAt).toBeInstanceOf(Date);
      expect(request.reviewerId).toBeNull();
      expect(request.rejectionReason).toBeNull();
    });
    it('debería aprobar una solicitud pendiente correctamente', () => {
      const request = createBasicRequest();
      const reviewerId = UniqueEntityID.generate();
      const reviewerName = 'Admin Super';
      request.approve(reviewerId, reviewerName);
      expect(request.status).toBe(RequestStatus.APPROVED);
      expect(request.reviewerId).toBe(reviewerId.toString());
      expect(request.reviewerName).toBe(reviewerName);
      const diff = new Date().getTime() - request.updatedAt.getTime();
      expect(diff).toBeLessThan(1000);
    });

    it('NO debería permitir aprobar una solicitud que ya no está pendiente (ej. ya aprobada)', () => {
      const request = createBasicRequest();
      const reviewerId = UniqueEntityID.generate();
      request.approve(reviewerId, 'Admin 1');
      const result = request.approve(reviewerId, 'Admin 2');
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toBe(
          'Solo se pueden aprobar solicitudes pendientes',
        );
      }
    });

    it('debería rechazar una solicitud pendiente con una razón válida', () => {
      const request = createBasicRequest();
      const reviewerId = UniqueEntityID.generate();
      const reason = 'Descripción insuficiente';

      request.reject(reviewerId, 'Admin Mod', reason);

      expect(request.status).toBe(RequestStatus.REJECTED);
      expect(request.rejectionReason).toBe(reason);
      expect(request.reviewerId).toBe(reviewerId.toString());
    });

    it('NO debería permitir rechazar una solicitud sin especificar razón (string vacío)', () => {
      const request = createBasicRequest();
      const reviewerId = UniqueEntityID.generate();

      const result = request.reject(reviewerId, 'Admin', '');
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toBe(
          'Se requiere una razón para rechazar una solicitud',
        );
      }
    });

    it('NO debería permitir rechazar una solicitud que ya fue aprobada', () => {
      const request = createBasicRequest();
      const reviewerId = UniqueEntityID.generate();
      request.approve(reviewerId, 'Admin Bueno');

      const result = request.reject(reviewerId, 'Admin Malo', 'Me arrepentí');

      expect(result.isLeft()).toBe(true);

      expect((result.value as ConflictError).errorMessage).toBe(
        'Solo se pueden rechazar solicitudes pendientes',
      );
    });
  });

  describe('White Box: Estructura Interna y Restauración', () => {
    it('debería reconstruir (restore) una solicitud antigua sin alterar sus datos históricos', () => {
      const oldDate = new Date('2024-05-01');
      const customId = UniqueEntityID.create(
        'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',
      );
      const reviewerId = UniqueEntityID.generate();

      const dbProps: CommunityRequestProps = {
        name: 'Comunidad Antigua',
        description: 'Desc',
        requesterId: 'user-old',
        requesterName: 'Old User',
        requesterEmail: validEmail,
        status: RequestStatus.REJECTED,
        reviewerId,
        reviewerName: 'Old Admin',
        rejectionReason: 'Duplicada',
        createdAt: oldDate,
        updatedAt: oldDate,
      };

      const restoredRequest = CommunityRequest.restore(dbProps, customId);
      expect(restoredRequest.id.toString()).toBe(
        'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',
      );
      expect(restoredRequest.status).toBe(RequestStatus.REJECTED);
      expect(restoredRequest.rejectionReason).toBe('Duplicada');
      expect(restoredRequest.createdAt).toEqual(oldDate);
    });

    it('debería exponer el email como string primitivo a través del getter', () => {
      const request = createBasicRequest();
      expect(typeof request.requesterEmail).toBe('string');
      expect(request.requesterEmail).toBe('community@example.com');
    });

    it('debería manejar correctamente el reviewerId nulo', () => {
      const request = createBasicRequest();
      expect(request.reviewerId).toBeNull();
    });

    it('debería exponer reviewerId como string si existe', () => {
      const request = createBasicRequest();
      const adminId = UniqueEntityID.create(
        'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      );

      request.approve(adminId, 'Admin');

      expect(typeof request.reviewerId).toBe('string');
      expect(request.reviewerId).toBe('dddddddd-dddd-4ddd-8ddd-dddddddddddd');
    });
  });
});
