import { Action, ActionProps } from './action.model';
import { ActionType } from './enums';

describe('Action Model (Unit Tests)', () => {
  const now = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(now.getDate() + 1);

  const mockUser = { id: 'user-123', name: 'Juan Perez' } as any;

  const createValidAction = (props: ActionProps): Action => {
    const result = Action.create(props);
    return (result as any)._value || (result as any).getValue();
  };

  const validProps: ActionProps = {
    name: 'Recogida de plásticos',
    description: 'Limpieza de la zona norte de la playa',
    ubi: 'Playa del Saler',
    type: ActionType.IN_PERSON,
    startDate: now,
    endDate: tomorrow,
    participants: [],
  };

  // ==========================================
  // GRUPO 1: CAJA NEGRA - CREACIÓN (create)
  // ==========================================
  describe('Caja Negra: Método create()', () => {
    test('Debe crear una acción válida con parámetros correctos', () => {
      const result = Action.create(validProps);
      expect(result).toBeDefined();
      const action = createValidAction(validProps);
      expect(action.name).toBe(validProps.name);
    });

    test('Debe fallar si no tiene nombre', () => {
      const result = Action.create({ ...validProps, name: '' });
      expect((result as any).isSuccess || (result as any).success).toBeFalsy();
    });

    test('Debe fallar si la fecha de fin es anterior a la de inicio', () => {
      const result = Action.create({
        ...validProps,
        startDate: tomorrow,
        endDate: now,
      });
      expect((result as any).isSuccess || (result as any).success).toBeFalsy();
    });

    test('Caja Blanca: Debe inicializar participantes si llegan como null', () => {
      const propsNullParticipants = {
        ...validProps,
        participants: null as any,
      };
      const action = createValidAction(propsNullParticipants);
      expect(Array.isArray(action.participants)).toBe(true);
    });
  });

  // ==========================================
  // GRUPO 2: CAJA BLANCA - GESTIÓN DE PARTICIPANTES
  // ==========================================
  describe('Gestión de Participantes (Bucles y Filtros)', () => {
    test('addParticipant: debe añadir un usuario correctamente', () => {
      const action = createValidAction(validProps);
      action.addParticipant(mockUser);
      expect(action.participants.length).toBe(1);
    });

    test('addParticipant: debe lanzar error si el usuario ya existe (Bucle .some)', () => {
      const action = createValidAction({
        ...validProps,
        participants: [mockUser],
      });
      expect(() => action.addParticipant(mockUser)).toThrow(
        'already a participant',
      );
    });

    test('removeParticipant: debe eliminar al usuario por ID (.filter)', () => {
      const action = createValidAction({
        ...validProps,
        participants: [mockUser],
      });
      action.removeParticipant('user-123');
      expect(action.participants.length).toBe(0);
    });
  });

  // ==========================================
  // GRUPO 3: GETTERS
  // ==========================================
  describe('Getters', () => {
    test('Debe retornar los valores correctos', () => {
      const action = createValidAction(validProps);
      expect(action.type).toBe(ActionType.IN_PERSON);
      expect(action.startDate).toEqual(validProps.startDate);
      expect(action.endDate).toEqual(validProps.endDate);
    });
  });
});
