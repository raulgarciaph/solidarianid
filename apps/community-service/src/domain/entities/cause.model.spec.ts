import { Cause, CauseProps } from './cause.model';
import { CauseStatus, ODS } from './enums';

describe('Cause Model (Unit Tests)', () => {
  const futureDate = new Date();
  futureDate.setFullYear(futureDate.getFullYear() + 1);

  const pastDate = new Date();
  pastDate.setFullYear(pastDate.getFullYear() - 1);

  const mockAction = (id: string, endDate: Date, participants: any[] = []) =>
    ({
      id,
      endDate,
      participants,
    }) as any;

  const createValidCause = (props: CauseProps): Cause => {
    const result = Cause.create(props);
    return (result as any)._value || (result as any).getValue();
  };

  const validProps: CauseProps = {
    name: 'Reforestación Amazonas',
    description: 'Plantación masiva de árboles',
    ubi: 'Amazonas',
    objectives: ['1000 árboles'],
    status: CauseStatus.OPEN,
    deadline: futureDate,
    ods: [ODS.CLIMATE_ACTION],
    actions: [],
  };

  // ==========================================
  // GRUPO 1: CAJA NEGRA - CREACIÓN
  // ==========================================
  describe('Caja Negra: Método create()', () => {
    test('Debe fallar si la fecha límite (deadline) es pasada', () => {
      const result = Cause.create({ ...validProps, deadline: pastDate });
      expect(result.success).toBeFalsy();
    });

    test('Debe asignar estado OPEN por defecto si no se proporciona', () => {
      const { status, ...propsWithoutStatus } = validProps;
      const cause = createValidCause(propsWithoutStatus as any);
      expect(cause.status).toBe(CauseStatus.OPEN);
    });

    test('Debe inicializar ODS como array vacío si es null', () => {
      const cause = createValidCause({ ...validProps, ods: null as any });
      expect(Array.isArray(cause.ods)).toBe(true);
    });
  });

  // ==========================================
  // GRUPO 2: CAJA BLANCA - GESTIÓN DE ACCIONES
  // ==========================================
  describe('Gestión de Acciones (Caminos Básicos)', () => {
    test('addAction: debe lanzar error si la causa está CLOSED', () => {
      const cause = createValidCause({
        ...validProps,
        status: CauseStatus.CLOSED,
      });
      expect(() => cause.addAction(mockAction('1', futureDate))).toThrow(
        'Cannot add actions to a closed cause',
      );
    });

    test('addAction: debe lanzar error si la acción termina después del deadline de la causa', () => {
      const cause = createValidCause(validProps);
      const invalidActionDate = new Date(futureDate.getTime() + 100000);
      const action = mockAction('1', invalidActionDate);
      expect(() => cause.addAction(action)).toThrow(
        'The action cannot end after the cause deadline',
      );
    });

    test('findAction: debe retornar la acción correcta si existe', () => {
      const action = mockAction('action-99', futureDate);
      const cause = createValidCause({
        ...validProps,
        actions: [action],
      });
      expect(cause.findAction('action-99')).toBeDefined();
    });
  });

  // ==========================================
  // GRUPO 3: CAJA BLANCA - BUCLES (CONTRIBUTORS)
  // ==========================================
  describe('Lógica de Contribuidores (Bucles Complejos)', () => {
    test('contributors: debe devolver una lista de usuarios únicos (Sin duplicados)', () => {
      const user1 = { id: 'u1', name: 'User 1' };
      const user2 = { id: 'u2', name: 'User 2' };
      const action1 = mockAction('a1', futureDate, [user1, user2]);
      const action2 = mockAction('a2', futureDate, [user1]);

      const cause = createValidCause({
        ...validProps,
        actions: [action1, action2],
      });

      const result = cause.contributors;
      expect(result.length).toBe(2);
      expect(result.map((u) => u.id)).toContain('u1');
      expect(result.map((u) => u.id)).toContain('u2');
    });
  });
});
