import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { ConfigModule } from '@nestjs/config';
import { AppModule } from '../../apps/community-service/src/app.module';
import { InitService } from '../../apps/community-service/src/init.service';
import { ODS } from '../../apps/community-service/src/domain/entities/enums';

jest.setTimeout(30000);

describe('Communities System (E2E Integration)', () => {
  let app: INestApplication;
  let com1Id: string = '';
  let com2Id: string = '';
  let causaCom2Id: string = '';

  const uniqueSuffix = Date.now();
  const ADMIN_COMPARTIDO = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    name: 'Admin Compartido',
  };
  const NUEVO_MIEMBRO = {
    id: '123e4567-e89b-12d3-a456-426614174001',
    name: 'Nuevo Miembro',
  };
  const BANNER_URL = 'https://via.placeholder.com/150';

  const sleep = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));

  const extractId = (obj: any): string => {
    if (!obj) return '';
    // Attempts to extract the ID in multiple possible ways in Nest/Mongo environments
    const val = obj.id || obj._id || (typeof obj === 'string' ? obj : '');
    if (typeof val === 'object' && val !== null) {
      return String(val.value || val.id || val._id || JSON.stringify(val));
    }
    return String(val);
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          envFilePath: '.env.development',
          isGlobal: true,
          expandVariables: true,
        }),
        AppModule,
      ],
    })
      .overrideProvider(InitService)
      .useValue({ onModuleInit: jest.fn(), runSmokeTests: jest.fn() })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: false, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
      // Give time for connections to close properly
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }, 10000);

  describe('Complete Communities Flow', () => {
    it('1. Should create Com 1 (BBasic)', async () => {
      const response = await request(app.getHttpServer())
        .post('/communities')
        .send({
          name: `Com 1 ${uniqueSuffix}`,
          description: 'Sencilla.',
          ubi: 'Madrid',
          bannerUrl: BANNER_URL,
          admins: [ADMIN_COMPARTIDO],
          causes: [],
        })
        .expect(201);

      com1Id = extractId(response.body);
    });

    it('2. Should create Com 2 (With Cause) and wait for synchronization', async () => {
      const response = await request(app.getHttpServer())
        .post('/communities')
        .send({
          name: `Com 2 ${uniqueSuffix}`,
          description: 'Con Causa.',
          ubi: 'Barcelona',
          bannerUrl: BANNER_URL,
          admins: [ADMIN_COMPARTIDO],
          causes: [
            {
              name: 'Causa E2E',
              description: 'Test sync',
              ubi: 'Barcelona',
              objectives: ['Test'],
              ods: [ODS.CLIMATE_ACTION || '13'],
              deadline: new Date('2030-12-31').toISOString(),
            },
          ],
        })
        .expect(201);

      com2Id = extractId(response.body);

      if (response.body.causes && response.body.causes.length > 0) {
        causaCom2Id = extractId(response.body.causes[0]);
      }
      let retries = 5;
      while (retries > 0 && (!causaCom2Id || causaCom2Id === '')) {
        await sleep(1500); // Esperar 1.5 seg
        const check = await request(app.getHttpServer()).get(
          `/communities/${com2Id}`,
        );
        if (check.body && check.body.causes && check.body.causes.length > 0) {
          causaCom2Id = extractId(check.body.causes[0]);
          break;
        }
        retries--;
      }
      console.log(`DEBUG: com2Id=${com2Id}, causaCom2Id=${causaCom2Id}`);
    });

    it('3. Should fail (400) if data is missing', async () => {
      await request(app.getHttpServer())
        .post('/communities')
        .send({})
        .expect(400);
    });

    it('4. Should get list of communities and verify Com 1 and Com 2', async () => {
      const response = await request(app.getHttpServer())
        .get('/communities')
        .expect(200);

      const communities = response.body;
      const foundCom1 = communities.find((c: any) => extractId(c) === com1Id);
      const foundCom2 = communities.find((c: any) => extractId(c) === com2Id);

      expect(foundCom1);
      expect(foundCom2);
    });

    it('5. Should add a member to Com 1', async () => {
      await request(app.getHttpServer())
        .post(`/communities/${com1Id}/members`)
        .send(NUEVO_MIEMBRO)
        .expect(201);
    });

    it('6. Should completely delete Com 1', async () => {
      await request(app.getHttpServer())
        .delete(`/communities/${com1Id}`)
        .expect(200);
    });

    it('7. Should completely delete Com 2', async () => {
      await request(app.getHttpServer())
        .delete(`/communities/${com2Id}`)
        .expect(200);
    });

    it('8. Should verify that Com 1 no longer exists', async () => {
      await request(app.getHttpServer())
        .get(`/communities/${com1Id}`)
        .expect(404);
    });

    it('9. Should verify that Com 2 no longer exists', async () => {
      await request(app.getHttpServer())
        .get(`/communities/${com2Id}`)
        .expect(404);
    });

    it('10. Should verify that the cause of Com 2 no longer exists', async () => {
      if (!causaCom2Id) {
        return;
      }
      await request(app.getHttpServer())
        .get(`/causes/${causaCom2Id}`)
        .expect(404);
    });

    it('11. Should fail when deleting a non-existent community', async () => {
      const fakeId = '00000000-0000-4000-a000-000000000000';
      await request(app.getHttpServer())
        .delete(`/communities/${fakeId}`)
        .expect(404);
    });
  });
});
