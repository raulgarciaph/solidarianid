import {
  ActionRequest,
  ActionType,
  ActionRequestProps,
} from './action-request';
import { RequestStatus } from './community-request';
import { Email } from '../value-objects/email.vo';
import { UniqueEntityID } from '@app/shared';

jest.mock('uuid', () => ({
  v4: () => '1234-5678-90ab-cdef',
  validate: () => true,
}));

describe('ActionRequest Aggregate', () => {
  let validEmail: Email;
  const requesterId = 'user-123';
  const requesterName = 'Ana Garcia';
  const validStartDate = new Date('2025-01-01');
  const validEndDate = new Date('2025-01-05');

  beforeAll(() => {
    // Instancia y extrae el email
    const emailResult = Email.create('ana@example.com');
    if (emailResult.isLeft()) {
      throw new Error(
        `Test setup failed (Email): ${emailResult.value.errorMessage}`,
      );
    }
    validEmail = emailResult.value;
  });

  const createBasicRequest = () =>
    ActionRequest.create({
      requesterId,
      requesterName,
      requesterEmail: validEmail,
      name: 'Limpieza de Playa',
      description: 'Vamos a limpiar la playa local',
      location: 'Playa del Sol',
      type: ActionType.IN_PERSON,
      startDate: validStartDate,
      endDate: validEndDate,
    });

  describe('Black Box: Comportamiento y Reglas de Negocio', () => {
    it('debería crear una ActionRequest válida con estado inicial PENDING', () => {
      const request = createBasicRequest();

      expect(request).toBeInstanceOf(ActionRequest);
      expect(request.status).toBe(RequestStatus.PENDING);
      expect(request.createdAt).toBeInstanceOf(Date);
      expect(request.reviewerId).toBeNull();
    });

    it('debería aprobar una solicitud pendiente correctamente', () => {
      const request = createBasicRequest();
      const reviewerId = UniqueEntityID.generate();
      const reviewerName = 'Admin Super';
      request.approve(reviewerId, reviewerName);
      expect(request.status).toBe(RequestStatus.APPROVED);
      expect(request.reviewerId).toBe(reviewerId.toString());
      expect(request.reviewerName).toBe(reviewerName);
      expect(new Date().getTime() - request.updatedAt.getTime()).toBeLessThan(
        1000,
      );
    });

    it('NO debería permitir aprobar una solicitud que ya no está pendiente', () => {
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

    it('debería rechazar una solicitud pendiente si se da una razón', () => {
      const request = createBasicRequest();
      const reviewerId = UniqueEntityID.generate();
      const reason = 'Falta información de seguridad';
      request.reject(reviewerId, 'Admin Mod', reason);
      expect(request.status).toBe(RequestStatus.REJECTED);
      expect(request.rejectionReason).toBe(reason);
      expect(request.reviewerId).toBe(reviewerId.toString());
    });

    it('NO debería permitir rechazar una solicitud sin razón (string vacío)', () => {
      const request = createBasicRequest();
      const reviewerId = UniqueEntityID.generate();

      const result = request.reject(reviewerId, 'Admin Mod', ''); // Razón vacía
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toBe(
          'Se requiere una razón para rechazar una solicitud',
        );
      }
    });

    it('NO debería permitir rechazar una solicitud ya aprobada', () => {
      const request = createBasicRequest();
      const reviewerId = UniqueEntityID.generate();
      request.approve(reviewerId, 'Admin Bueno');
      const result = request.reject(
        reviewerId,
        'Admin Malo',
        'Cambié de opinión',
      );
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toBe(
          'Solo se pueden rechazar solicitudes pendientes',
        );
      }
    });
  });
  describe('White Box: Estructura Interna y Restauración', () => {
    it('debería reconstruir (restore) una solicitud antigua sin cambiar sus fechas ni estado', () => {
      const oldDate = new Date('2023-01-01');
      const customId = UniqueEntityID.create(
        'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',
      );
      const reviewerId = UniqueEntityID.generate();

      const dbProps: ActionRequestProps = {
        requesterId: 'user-old',
        requesterName: 'Old User',
        requesterEmail: validEmail,
        name: 'Evento Pasado',
        description: 'Desc',
        location: 'Site',
        type: ActionType.DONATION,
        startDate: oldDate,
        endDate: oldDate,
        status: RequestStatus.REJECTED,
        reviewerId,
        reviewerName: 'Old Admin',
        rejectionReason: 'Incompleto',
        createdAt: oldDate,
        updatedAt: oldDate,
      };

      const restoredRequest = ActionRequest.restore(dbProps, customId);
      expect(restoredRequest.id.toString()).toBe(
        'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',
      );
      expect(restoredRequest.status).toBe(RequestStatus.REJECTED);
      expect(restoredRequest.createdAt).toEqual(oldDate);
      expect(restoredRequest.rejectionReason).toBe('Incompleto');
    });

    it('debería exponer el email como string primitivo a través del getter', () => {
      const request = createBasicRequest();
      expect(typeof request.requesterEmail).toBe('string');
      expect(request.requesterEmail).toBe('ana@example.com');
    });

    it('debería manejar correctamente el reviewerId nulo en el getter', () => {
      const request = createBasicRequest();
      expect(request.reviewerId).toBeNull();
    });
  });
});
