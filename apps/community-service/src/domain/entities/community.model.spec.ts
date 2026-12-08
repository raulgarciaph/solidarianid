// community.model.spec.ts
import { Community, CommunityProps } from './community.model';

describe('Community Model (Unit Tests)', () => {
  const mockAdmin = { id: 'admin-1' } as any;
  const mockUser = { id: 'user-1' } as any;
  const mockCause = {
    id: { toString: () => 'cause-1' },
    name: 'Ayuda Local',
    addAction: jest.fn(),
    removeAction: jest.fn(),
  } as any;

  const createValidCommunity = (props: CommunityProps): Community => {
    const result = Community.create(props);
    return (result as any)._value || (result as any).getValue();
  };

  const validProps: CommunityProps = {
    name: 'Comunidad Solidaria',
    description: 'Descripción válida de la comunidad',
    ubi: 'Madrid, España',
    creationYear: new Date(),
    active: true,
    bannerUrl: 'http://image.com/banner.jpg',
    admins: [mockAdmin],
    causes: [],
    members: [],
  };

  // ==========================================
  // GRUPO 1: TÉCNICAS DE CAJA NEGRA (Creación y Estado Inicial)
  // ==========================================
  describe('Caja Negra: Método create()', () => {
    test('Debe crear una comunidad válida con todos los parámetros correctos', () => {
      const result = Community.create(validProps);
      expect(result).toBeDefined();
      const community = createValidCommunity(validProps);
      expect(community.name).toBe(validProps.name);
    });

    test('Debe fallar si el nombre tiene menos de 5 caracteres', () => {
      const invalidProps = { ...validProps, name: 'Hola' };
      const result = Community.create(invalidProps);
      expect(result.success).toBeFalsy();
    });

    test('Debe fallar si no hay administradores en la creación (Requisito de integridad)', () => {
      const invalidProps = { ...validProps, admins: [] };
      const result = Community.create(invalidProps);
      expect(result.success).toBeFalsy();
    });

    test('Debe permitir crear una comunidad inactiva desde el inicio', () => {
      const inactiveProps = { ...validProps, active: false };
      const community = createValidCommunity(inactiveProps);
      expect(community.active).toBe(false);
    });
  });

  // ==========================================
  // GRUPO 2: GESTIÓN DE MIEMBROS (Caja Blanca: Caminos y Flujos)
  // ==========================================
  describe('Gestión de Miembros', () => {
    test('addMember: debe agregar un miembro si la comunidad está activa', () => {
      const community = createValidCommunity(validProps);
      community.addMember(mockUser);
      expect(community.members.length).toBe(1);
    });

    test('addMember: debe lanzar error si la comunidad está inactiva (Camino de excepción)', () => {
      const community = createValidCommunity({
        ...validProps,
        active: false,
      });
      expect(() => community.addMember(mockUser)).toThrow('Inactive community');
    });

    test('addMember: debe lanzar error si el miembro ya existe (Bucle/Búsqueda)', () => {
      const community = createValidCommunity({
        ...validProps,
        members: [mockUser],
      });
      expect(() => community.addMember(mockUser)).toThrow(
        'Member already exists',
      );
    });

    test('removeMember: debe eliminar un miembro existente', () => {
      const community = createValidCommunity({
        ...validProps,
        members: [mockUser],
      });
      community.removeMember('user-1');
      expect(community.members.length).toBe(0);
    });

    test('removeMember: debe lanzar error si el miembro no existe', () => {
      const community = createValidCommunity(validProps);
      expect(() => community.removeMember('non-existent')).toThrow(
        'Member not found',
      );
    });

    test('removeMember: debe eliminar correctamente un miembro cuando hay múltiples miembros', () => {
      const anotherUser = { id: 'user-2' } as any;
      const community = createValidCommunity({
        ...validProps,
        members: [mockUser, anotherUser],
      });
      community.removeMember('user-1');
      expect(community.members.length).toBe(1);
      expect(community.members[0].id).toBe('user-2');
    });
  });

  // ==========================================
  // GRUPO 3: GESTIÓN DE CAUSAS Y ACCIONES (Caja Blanca: Integración)
  // ==========================================
  describe('Gestión de Causas', () => {
    test('addCause: debe añadir una causa correctamente', () => {
      const community = createValidCommunity(validProps);
      community.addCause(mockCause);
      expect(community.causes.length).toBe(1);
    });

    test('addCause: debe lanzar error si el nombre de la causa está duplicado (Ignorando IDs)', () => {
      const community = createValidCommunity({
        ...validProps,
        causes: [mockCause],
      });
      const duplicateNameCause = {
        id: 'cause-different',
        name: 'Ayuda Local',
      } as any;
      expect(() => community.addCause(duplicateNameCause)).toThrow(
        'already exists',
      );
    });

    test('removeCause: debe eliminar una causa y no afectar a las demás', () => {
      const otherCause = {
        id: { toString: () => 'cause-2' },
        name: 'Otra',
      } as any;
      const community = createValidCommunity({
        ...validProps,
        causes: [mockCause, otherCause],
      });
      community.removeCause('cause-1');
      expect(community.causes.length).toBe(1);
      expect(community.causes[0].id.toString()).toBe('cause-2');
    });

    test('removeCause: debe lanzar error si la causa no existe', () => {
      const community = createValidCommunity(validProps);
      expect(() => community.removeCause('non-existent')).toThrow(
        'does not exist',
      );
    });

    test('removeCausa: debe eliminar la accion a través de la causa hija', () => {
      const community = createValidCommunity({
        ...validProps,
        causes: [mockCause],
      });
      community.removeCause('cause-1');
      expect(community.causes.length).toBe(0);
    });

    test('add action to cause: debe añadir una acción a una causa existente', () => {
      const community = createValidCommunity({
        ...validProps,
        causes: [mockCause],
      });
      const mockAction = { id: 'action-id-99', name: 'Limpieza' } as any;
      community.addActionToCause('cause-1', mockAction);
      expect(mockCause.addAction).toHaveBeenCalledWith(mockAction);
    });

    test('removeActionFromCause: debe llamar al método removeAction de la causa hija', () => {
      const community = createValidCommunity({
        ...validProps,
        causes: [mockCause],
      });
      community.removeActionFromCause('cause-1', 'action-id-99');
      expect(mockCause.removeAction).toHaveBeenCalledWith('action-id-99');
    });
  });

  // ==========================================
  // GRUPO 4: GESTIÓN DE ADMINISTRADORES (Caja Blanca: Lógica de Estado)
  // ==========================================
  describe('Gestión de Administradores', () => {
    test('addAdmin: debe añadir un nuevo administrador', () => {
      const community = createValidCommunity(validProps);
      const newAdmin = { id: 'admin-2' } as any;
      community.addAdmin(newAdmin);
      expect(community.admins.length).toBe(2);
    });

    test('addAdmin: debe lanzar error si el usuario ya es administrador (Protección de duplicados)', () => {
      const community = createValidCommunity(validProps);
      expect(() => community.addAdmin(mockAdmin)).toThrow('already an admin');
    });

    test('removeAdmin: debe permitir la eliminación si quedan suficientes admins', () => {
      const community = createValidCommunity({
        ...validProps,
        admins: [mockAdmin, { id: 'admin-2' } as any],
      });
      community.removeAdmin('admin-1');
      expect(community.admins[0].id).toBe('admin-2');
    });
  });

  // ==========================================
  // GRUPO 5: SETTERS Y ACTUALIZACIONES (Caja Negra: Validaciones)
  // ==========================================
  describe('Actualización de Propiedades (Setters)', () => {
    test('changeName: debe actualizar el nombre correctamente', () => {
      const community = createValidCommunity(validProps);
      community.changeName('Nuevo Nombre Comunitario');
      expect(community.name).toBe('Nuevo Nombre Comunitario');
    });

    test('changeUbi: debe actualizar la ubicación geográfica', () => {
      const community = createValidCommunity(validProps);
      community.changeUbi('Valencia, España');
      expect(community.ubi).toBe('Valencia, España');
    });

    test('changeDescription: debe fallar si la nueva descripción es demasiado corta (si aplica Guard)', () => {
      const community = createValidCommunity(validProps);
      // Suponiendo que el modelo tiene validación en el setter
      expect(() => community.changeDescription('')).toThrow();
    });

    test('changeName: debe fallar si el nuevo nombre es demasiado corto', () => {
      const community = createValidCommunity(validProps);
      expect(() => community.changeName('abc')).toThrow();
    });

    test('changeDescription: debe actualizar la descripción correctamente', () => {
      const community = createValidCommunity(validProps);
      community.changeDescription('Nueva descripción válida');
      expect(community.description).toBe('Nueva descripción válida');
    });

    test('toggleActive: debe permitir activar y desactivar la comunidad', () => {
      const community = createValidCommunity(validProps);
      community.deactivate();
      expect(community.active).toBe(false);
      community.props.active = true;
      expect(community.active).toBe(true);
    });

    test('changeBannerUrl: debe actualizar la URL del banner', () => {
      const community = createValidCommunity(validProps);
      community.changeBannerUrl('http://newimage.com/banner2.jpg');
      expect(community.bannerUrl).toBe('http://newimage.com/banner2.jpg');
    });

    test('changeBannerUrl: debe aceptar URLs vacías o nulas (si es opcional)', () => {
      const community = createValidCommunity(validProps);
      community.changeBannerUrl('');
      expect(community.bannerUrl).toBe('');
      community.changeBannerUrl(null as any);
      expect(community.bannerUrl).toBeNull();
    });

    test('getters: deben devolver las propiedades correctas', () => {
      const community = createValidCommunity(validProps);
      expect(community.name).toBe(validProps.name);
      expect(community.description).toBe(validProps.description);
      expect(community.ubi).toBe(validProps.ubi);
      expect(community.creationYear).toBe(validProps.creationYear);
      expect(community.active).toBe(validProps.active);
      expect(community.admins).toBe(validProps.admins);
      expect(community.causes).toBe(validProps.causes);
      expect(community.members).toBe(validProps.members);
      expect(community.bannerUrl).toBe(validProps.bannerUrl);
    });

    test('deactivate: debe establecer active a false', () => {
      const community = createValidCommunity(validProps);
      community.deactivate();
      expect(community.active).toBe(false);
    });

    test('activate: debe establecer active a true', () => {
      const community = createValidCommunity({
        ...validProps,
        active: false,
      });
      community.activate();
      expect(community.active).toBe(true);
    });
  });
});
