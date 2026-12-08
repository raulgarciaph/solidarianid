import { CauseRequest, CauseRequestProps } from './cause-request';
import { RequestStatus } from './community-request';
import { Email } from '../value-objects/email.vo';
import { UniqueEntityID } from '@app/shared';

jest.mock('uuid', () => ({
  v4: () => '1234-5678-90ab-cdef',
  validate: () => true,
}));

describe('CauseRequest Aggregate', () => {
  let validEmail: Email;
  const requesterId = 'user-cause-123';
  const requesterName = 'Ong Salvemos';
  const validDeadline = new Date('2025-12-31');
  const validObjectives = ['Reforestar zona norte', 'Educar sobre reciclaje'];
  const validOds = ['ODS 13', 'ODS 15'];

  beforeAll(() => {
    // Instancia y extrae el email
    const emailResult = Email.create('ong@example.com');
    if (emailResult.isLeft()) {
      throw new Error(
        `Test setup failed (Email): ${emailResult.value.errorMessage}`,
      );
    }
    validEmail = emailResult.value;
  });
  const createBasicRequest = () =>
    CauseRequest.create({
      requesterId,
      requesterName,
      requesterEmail: validEmail,
      name: 'Reforestación Masiva',
      description: 'Proyecto para plantar 1000 árboles',
      location: 'Bosque Central',
      deadline: validDeadline,
      objectives: validObjectives,
      ods: validOds,
    });

  describe('Black Box: Comportamiento y Reglas de Negocio', () => {
    it('debería crear una CauseRequest válida con estado inicial PENDING y arrays correctos', () => {
      const request = createBasicRequest();

      expect(request).toBeInstanceOf(CauseRequest);
      expect(request.status).toBe(RequestStatus.PENDING);
      expect(request.objectives.length).toBe(2);
      expect(request.ods).toContain('ODS 13');
      expect(request.reviewerId).toBeNull();
    });

    it('debería aprobar una causa pendiente correctamente', () => {
      const request = createBasicRequest();
      const reviewerId = UniqueEntityID.generate();
      const reviewerName = 'Admin Causa';

      request.approve(reviewerId, reviewerName);

      expect(request.status).toBe(RequestStatus.APPROVED);
      expect(request.reviewerId).toBe(reviewerId.toString());
      expect(request.reviewerName).toBe(reviewerName);
      expect(new Date().getTime() - request.updatedAt.getTime()).toBeLessThan(
        1000,
      );
    });

    it('NO debería permitir aprobar una causa que ya fue rechazada', () => {
      const request = createBasicRequest();
      const reviewerId = UniqueEntityID.generate();

      request.reject(reviewerId, 'Admin', 'Falta presupuesto');

      const result = request.approve(reviewerId, 'Admin');
      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value.errorMessage).toBe(
          'Solo se pueden aprobar solicitudes pendientes',
        );
      }
    });

    it('debería rechazar una causa pendiente con una razón válida', () => {
      const request = createBasicRequest();
      const reviewerId = UniqueEntityID.generate();
      const reason = 'Objetivos poco claros';

      request.reject(reviewerId, 'Admin Strict', reason);

      expect(request.status).toBe(RequestStatus.REJECTED);
      expect(request.rejectionReason).toBe(reason);
      expect(request.reviewerId).toBe(reviewerId.toString());
    });

    it('NO debería permitir rechazar una causa sin especificar razón', () => {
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
  });

  describe('White Box: Estructura Interna y Restauración', () => {
    it('debería reconstruir (restore) una causa aprobada manteniendo sus datos históricos', () => {
      const oldDate = new Date('2024-01-01');
      const customId = UniqueEntityID.create(
        'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      );
      const reviewerId = UniqueEntityID.generate();

      const dbProps: CauseRequestProps = {
        requesterId: 'user-old',
        requesterName: 'Old User',
        requesterEmail: validEmail,
        name: 'Causa Antigua',
        description: 'Desc',
        location: 'Site',
        deadline: oldDate,
        objectives: ['Obj 1'],
        ods: ['ODS 1'],
        status: RequestStatus.APPROVED,
        reviewerId,
        reviewerName: 'Old Admin',
        rejectionReason: null,
        createdAt: oldDate,
        updatedAt: oldDate,
      };

      const restoredRequest = CauseRequest.restore(dbProps, customId);

      expect(restoredRequest.status).toBe(RequestStatus.APPROVED);
      expect(restoredRequest.createdAt).toEqual(oldDate);
      expect(restoredRequest.objectives[0]).toBe('Obj 1');
      expect(restoredRequest.id.equals(customId)).toBe(true);
    });

    it('debería exponer el email y arrays correctamente mediante los getters', () => {
      const request = createBasicRequest();

      expect(typeof request.requesterEmail).toBe('string');
      expect(request.requesterEmail).toBe('ong@example.com');

      expect(Array.isArray(request.objectives)).toBe(true);
      expect(Array.isArray(request.ods)).toBe(true);
    });

    it('debería manejar correctamente el deadline', () => {
      const request = createBasicRequest();
      expect(request.deadline).toBeInstanceOf(Date);
      expect(request.deadline.toISOString()).toBe(validDeadline.toISOString());
    });
  });
});
