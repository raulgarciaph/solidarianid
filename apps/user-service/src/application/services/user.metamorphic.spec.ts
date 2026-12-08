import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from './user.service';
import { User } from '../../domain/user';

let inMemoryUsers: Map<string, User> = new Map();

const generateValidUserData = (suffix: string) => ({
  name: 'TestUser',
  surname: 'Metamorphic',
  email: `test${suffix}@example.com`,
  birthdate: new Date('1990-01-15'),
  username: `testuser${suffix}`,
  surname2: 'Optional',
});

const mockUserRepository = {
  save: jest.fn().mockImplementation((user: User) => {
    inMemoryUsers.set(user.id.value, user);
    return Promise.resolve();
  }),
  findById: jest.fn().mockImplementation((id: string) => {
    return Promise.resolve(inMemoryUsers.get(id));
  }),
  findByUsername: jest.fn().mockImplementation((username: string) => {
    for (const user of inMemoryUsers.values()) {
      if (user.username === username) return Promise.resolve(user);
    }
    return Promise.resolve(undefined);
  }),
  findByEmail: jest.fn().mockImplementation((email: string) => {
    for (const user of inMemoryUsers.values()) {
      if (user.email === email) return Promise.resolve(user);
    }
    return Promise.resolve(undefined);
  }),
  getAll: jest.fn().mockImplementation(() => {
    return Promise.resolve(Array.from(inMemoryUsers.values()));
  }),
  remove: jest.fn().mockImplementation((id: string) => {
    const existed = inMemoryUsers.has(id);
    inMemoryUsers.delete(id);
    return Promise.resolve(existed);
  }),
  getRegistrationStats: jest.fn().mockImplementation(() => {
    return Promise.resolve({
      total: inMemoryUsers.size,
      thisMonthCount: 0,
      byMonth: [],
    });
  }),
};

describe('Pruebas Metamórficas - UserService', () => {
  let service: UserService;

  const expectRightUser = (result: any): User => {
    expect(result.isRight()).toBe(true);
    if (result.isLeft()) {
      throw new Error(`Expected Right, got Left: ${result.value.errorMessage}`);
    }
    return result.value as User;
  };

  const expectLeft = (result: any, errorMessage: string) => {
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toBe(errorMessage);
    }
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    inMemoryUsers = new Map();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: 'UserRepository', useValue: mockUserRepository },
      ],
    })
      .overrideProvider(UserService)
      .useFactory({
        factory: () => {
          const svc = new UserService(mockUserRepository);
          return svc;
        },
      })
      .compile();

    service = module.get<UserService>(UserService);
  });

  describe('MR1: Aditividad - Crear N usuarios incrementa el total en N', () => {
    it('MR1.1: Crear 3 usuarios debe incrementar getAll().length en exactamente 3', async () => {
      const initialCount = (await service.getAll()).length;

      const usersToCreate = [
        generateValidUserData('_mr1_1'),
        generateValidUserData('_mr1_2'),
        generateValidUserData('_mr1_3'),
      ];

      for (const userData of usersToCreate) {
        await service.create(
          userData.name,
          userData.surname,
          userData.email,
          userData.birthdate,
          userData.username,
          userData.surname2,
        );
      }

      const finalCount = (await service.getAll()).length;
      expect(finalCount).toBe(initialCount + usersToCreate.length);
    });

    it('MR1.2: Crear K usuarios secuencialmente produce K entradas en BD', async () => {
      const K = 5;

      for (let i = 0; i < K; i++) {
        const data = generateValidUserData(`_mr1_2_${i}`);
        await service.create(
          data.name,
          data.surname,
          data.email,
          data.birthdate,
          data.username,
          data.surname2,
        );
      }

      const allUsers = await service.getAll();
      expect(allUsers.length).toBe(K);
    });
  });

  describe('MR2: Inversión - Crear + Eliminar = Estado Original', () => {
    it('MR2.1: create + remove devuelve al estado original', async () => {
      const existing1 = generateValidUserData('_existing1');
      const existing2 = generateValidUserData('_existing2');
      await service.create(
        existing1.name,
        existing1.surname,
        existing1.email,
        existing1.birthdate,
        existing1.username,
      );
      await service.create(
        existing2.name,
        existing2.surname,
        existing2.email,
        existing2.birthdate,
        existing2.username,
      );

      const originalIds = (await service.getAll())
        .map((u) => u.id.value)
        .sort();
      const originalCount = originalIds.length;

      const tempData = generateValidUserData('_temp_inverse');
      const tempUserResult = await service.create(
        tempData.name,
        tempData.surname,
        tempData.email,
        tempData.birthdate,
        tempData.username,
      );
      const tempUser = expectRightUser(tempUserResult);

      expect((await service.getAll()).length).toBe(originalCount + 1);

      await service.remove(tempUser.id.value);

      const finalIds = (await service.getAll()).map((u) => u.id.value).sort();
      expect(finalIds).toEqual(originalIds);
      expect((await service.getAll()).length).toBe(originalCount);
    });

    it('MR2.2: update + update inverso devuelve al valor original', async () => {
      const data = generateValidUserData('_mr2_2');
      const userResult = await service.create(
        data.name,
        data.surname,
        data.email,
        data.birthdate,
        data.username,
      );
      const user = expectRightUser(userResult);

      const originalUsername = user.username;
      const updatedUsername = 'nuevo_usuario_22';

      await service.update(
        user.id.value,
        undefined,
        undefined,
        undefined,
        updatedUsername,
      );

      const updatedUser = await service.findById(user.id.value);
      expect(updatedUser?.username).toBe(updatedUsername);

      await service.update(
        user.id.value,
        undefined,
        undefined,
        undefined,
        originalUsername,
      );

      const finalUser = await service.findById(user.id.value);
      expect(finalUser?.username).toBe(originalUsername);
    });
  });

  describe('MR3: Permutación - Orden de creación no afecta resultado', () => {
    it('MR3.1: Crear [A,B,C] vs [C,A,B] produce mismo conjunto de emails', async () => {
      const usersData = [
        generateValidUserData('_perm_a'),
        generateValidUserData('_perm_b'),
        generateValidUserData('_perm_c'),
      ];

      for (const data of usersData) {
        await service.create(
          data.name,
          data.surname,
          data.email,
          data.birthdate,
          data.username,
        );
      }
      const result1Emails = (await service.getAll()).map((u) => u.email).sort();

      inMemoryUsers.clear();

      const permutedOrder = [usersData[2], usersData[0], usersData[1]];
      for (const data of permutedOrder) {
        await service.create(
          data.name,
          data.surname,
          data.email,
          data.birthdate,
          data.username,
        );
      }
      const result2Emails = (await service.getAll()).map((u) => u.email).sort();

      expect(result1Emails).toEqual(result2Emails);
    });
  });

  describe('MR4: Inclusión - Subconjuntos mantienen relación de inclusión', () => {
    it('MR4.1: Usuarios creados en sesión A son subconjunto de sesión B extendida', async () => {
      const setA = [
        generateValidUserData('_inc_1'),
        generateValidUserData('_inc_2'),
      ];

      for (const data of setA) {
        await service.create(
          data.name,
          data.surname,
          data.email,
          data.birthdate,
          data.username,
        );
      }
      const emailsA = new Set((await service.getAll()).map((u) => u.email));

      const additionalUsers = [
        generateValidUserData('_inc_3'),
        generateValidUserData('_inc_4'),
        generateValidUserData('_inc_5'),
      ];

      for (const data of additionalUsers) {
        await service.create(
          data.name,
          data.surname,
          data.email,
          data.birthdate,
          data.username,
        );
      }
      const emailsB = new Set((await service.getAll()).map((u) => u.email));

      const aIsSubsetOfB = [...emailsA].every((email) => emailsB.has(email));
      expect(aIsSubsetOfB).toBe(true);
      expect(emailsA.size).toBeLessThan(emailsB.size);
    });
  });

  describe('MR5: Idempotencia - Múltiples actualizaciones iguales = Una actualización', () => {
    it('MR5.1: Actualizar username N veces con mismo valor = 1 vez', async () => {
      const data = generateValidUserData('_idemp');
      const userResult = await service.create(
        data.name,
        data.surname,
        data.email,
        data.birthdate,
        data.username,
      );
      const user = expectRightUser(userResult);

      const newUsername = 'usuario_idempotente';

      await service.update(
        user.id.value,
        undefined,
        undefined,
        undefined,
        newUsername,
      );
      const stateAfter1 = (await service.findById(user.id.value))?.username;

      for (let i = 0; i < 5; i++) {
        await service.update(
          user.id.value,
          undefined,
          undefined,
          undefined,
          newUsername,
        );
      }
      const stateAfterN = (await service.findById(user.id.value))?.username;

      expect(stateAfter1).toBe(stateAfterN);
      expect(stateAfterN).toBe(newUsername);
    });

    it('MR5.2: Buscar mismo usuario múltiples veces devuelve mismo resultado', async () => {
      const data = generateValidUserData('_idemp_find');
      const createdUserResult = await service.create(
        data.name,
        data.surname,
        data.email,
        data.birthdate,
        data.username,
      );
      const createdUser = expectRightUser(createdUserResult);

      const results: (User | undefined)[] = [];
      for (let i = 0; i < 5; i++) {
        results.push(await service.findById(createdUser.id.value));
      }

      const allSameId = results.every(
        (r) => r?.id.value === createdUser.id.value,
      );
      expect(allSameId).toBe(true);
    });
  });

  describe('MR6: Composición - Operaciones compuestas predecibles', () => {
    it('MR6.1: (Create A, Create B, Remove A) equivale a (Create B)', async () => {
      const userA = generateValidUserData('_comp_a');
      const userB = generateValidUserData('_comp_b');

      const createdAResult = await service.create(
        userA.name,
        userA.surname,
        userA.email,
        userA.birthdate,
        userA.username,
      );
      const createdA = expectRightUser(createdAResult);
      await service.create(
        userB.name,
        userB.surname,
        userB.email,
        userB.birthdate,
        userB.username,
      );
      await service.remove(createdA.id.value);

      const composedEmails = (await service.getAll())
        .map((u) => u.email)
        .sort();

      inMemoryUsers.clear();
      await service.create(
        userB.name,
        userB.surname,
        userB.email,
        userB.birthdate,
        userB.username,
      );

      const simpleEmails = (await service.getAll()).map((u) => u.email).sort();

      expect(composedEmails).toEqual(simpleEmails);
    });

    it('MR6.2: (Create + Update username + Update iconUrl) = Estado final predecible', async () => {
      const data = generateValidUserData('_comp_update');
      const userResult = await service.create(
        data.name,
        data.surname,
        data.email,
        data.birthdate,
        data.username,
      );
      const user = expectRightUser(userResult);

      const newUsername = 'usuario_compuesto';
      const newIconUrl = 'https://example.com/icon-compose.png';

      await service.update(
        user.id.value,
        undefined,
        undefined,
        undefined,
        newUsername,
      );
      await service.update(
        user.id.value,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        newIconUrl,
      );

      const finalUser = await service.findById(user.id.value);
      expect(finalUser?.username).toBe(newUsername);
      expect(finalUser?.userIconUrl).toBe(newIconUrl);
      expect(finalUser?.email).toBe(data.email);
    });
  });

  describe('MR7: Unicidad - Emails y usernames son únicos', () => {
    it('MR7.1: Crear usuario con email duplicado debe fallar', async () => {
      const data1 = generateValidUserData('_uniq1');
      await service.create(
        data1.name,
        data1.surname,
        data1.email,
        data1.birthdate,
        data1.username,
      );

      const data2 = generateValidUserData('_uniq2');
      data2.email = data1.email;

      const result = await service.create(
        data2.name,
        data2.surname,
        data2.email,
        data2.birthdate,
        data2.username,
      );
      expectLeft(result, 'Email already exists');

      // El total no debe haber cambiado
      expect((await service.getAll()).length).toBe(1);
    });

    it('MR7.2: Crear usuario con username duplicado debe fallar', async () => {
      const data1 = generateValidUserData('_uniq_user1');
      await service.create(
        data1.name,
        data1.surname,
        data1.email,
        data1.birthdate,
        data1.username,
      );

      const data2 = generateValidUserData('_uniq_user2');
      data2.username = data1.username;

      const result = await service.create(
        data2.name,
        data2.surname,
        data2.email,
        data2.birthdate,
        data2.username,
      );
      expectLeft(result, 'Username already exists');

      expect((await service.getAll()).length).toBe(1);
    });

    it('MR7.3: N intentos de duplicación no incrementan el contador', async () => {
      const data = generateValidUserData('_uniq_multi');
      await service.create(
        data.name,
        data.surname,
        data.email,
        data.birthdate,
        data.username,
      );

      const countAfterFirst = (await service.getAll()).length;

      for (let i = 0; i < 5; i++) {
        const result = await service.create(
          data.name,
          data.surname,
          data.email,
          data.birthdate,
          data.username,
        );
        expectLeft(result, 'Username already exists');
      }

      expect((await service.getAll()).length).toBe(countAfterFirst);
    });
  });

  describe('MR8: Monotonía - Añadir usuarios nunca decrementa estadísticas', () => {
    it('MR8.1: getStats().total es monótonamente creciente al añadir usuarios', async () => {
      const totals: number[] = [];

      for (let i = 0; i < 5; i++) {
        const data = generateValidUserData(`_mono_${i}`);
        await service.create(
          data.name,
          data.surname,
          data.email,
          data.birthdate,
          data.username,
        );
        const stats = await service.getStats();
        totals.push(stats.total);
      }

      for (let i = 1; i < totals.length; i++) {
        expect(totals[i]).toBeGreaterThanOrEqual(totals[i - 1]);
      }

      for (let i = 1; i < totals.length; i++) {
        expect(totals[i]).toBe(totals[i - 1] + 1);
      }
    });
  });
});
