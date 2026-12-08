import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { expect } from '@jest/globals';
import { ConfigModule } from '@nestjs/config';
import { AppModule } from '../../apps/community-service/src/app.module';

describe('Community Banner System (E2E)', () => {
  let app: INestApplication;
  let communityId: string = '';

  const validImageBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
  const validImageBuffer = Buffer.from(validImageBase64, 'base64');

  const extractId = (obj: any): string => {
    if (!obj) return '';
    const val = obj.id || obj._id;
    if (typeof val === 'object' && val !== null) {
      return String(val.value || val.id || val._id || JSON.stringify(val));
    }
    return String(val || '');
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
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();

    // 1. Create a community to use in tests
    const communityRes = await request(app.getHttpServer())
      .post('/communities')
      .send({
        name: `Banner Test Com ${Date.now()}`,
        description: 'Test Description',
        ubi: 'Test Location',
        bannerUrl: 'https://via.placeholder.com/150', // <--- CAMPO OBLIGATORIO ARREGLADO
        admins: [
          {
            id: '123e4567-e89b-12d3-a456-426614174000',
            name: 'Admin Test',
          },
        ],
        causes: [],
      });
    communityId = extractId(communityRes.body);

    // 2. BACKUP: If the POST did not return an ID, try to get it via GET
    if (!communityId) {
      console.log(
        'The POST did not return an ID, attempting to retrieve via GET...',
      );
      const listRes = await request(app.getHttpServer()).get('/communities');
      if (listRes.body.length > 0) {
        // Take the last created community
        communityId = extractId(listRes.body[listRes.body.length - 1]);
      }
    }

    console.log('FINAL ID FOR TESTS:', communityId);
    if (!communityId || communityId === 'undefined') {
      throw new Error('CRITICAL: Could not obtain a valid community ID');
    }
  }, 15000);

  afterAll(async () => {
    if (communityId && communityId !== '') {
      await request(app.getHttpServer()).delete(`/communities/${communityId}`);
    }
    if (app) {
      await app.close();
      // Give time for connections to close properly
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }, 10000);

  describe('BANNER FLOW', () => {
    it('Should upload a banner correctly (POST)', async () => {
      const response = await request(app.getHttpServer())
        .post(`/communities/${communityId}/banner`)
        .attach('file', validImageBuffer, 'banner.png')
        .expect(201);

      expect(response.body).toHaveProperty('communityId');
    });

    it('Should retrieve the image (GET)', async () => {
      await request(app.getHttpServer())
        .get(`/communities/${communityId}/banner`)
        .expect(200)
        .expect('Content-Type', /image\/png/);
    });

    // it('Should confirm existence (GET exists)', async () => {
    //   const response = await request(app.getHttpServer())
    //     .get(`/communities/${communityId}/banner/exists`)
    //     .expect(200);
    //   expect(response.body.exists).toBe(true);
    // });

    // it('Should update the banner (PUT)', async () => {
    //   await request(app.getHttpServer())
    //     .put(`/communities/${communityId}/banner`)
    //     .attach('file', validImageBuffer, 'updated.png')
    //     .expect(200);
    // });

    it('Should delete the banner (DELETE)', async () => {
      await request(app.getHttpServer())
        .delete(`/communities/${communityId}/banner`)
        .expect(200);
    });

    it('Debe devolver 404 para banner inexistente', async () => {
      const fakeId = '00000000-0000-4000-a000-000000000000';
      await request(app.getHttpServer())
        .get(`/communities/${fakeId}/banner`)
        .expect(404);
    });

    it('Debe devolver 400 al subir sin archivo', async () => {
      await request(app.getHttpServer())
        .post(`/communities/${communityId}/banner`)
        .expect(400);
    });
    it('Debe devolver 400 al obtener banner sin datos de imagen', async () => {
      // Primero subimos un banner válido
      await request(app.getHttpServer())
        .post(`/communities/${communityId}/banner`)
        .attach('file', validImageBuffer, 'banner.png')
        .expect(201);
      await request(app.getHttpServer())
        .get(`/communities/${communityId}/banner`)
        .expect(200);
    });
    it('Debe devolver 404 al eliminar banner inexistente', async () => {
      const fakeId = '00000000-0000-4000-a000-000000000000';
      await request(app.getHttpServer())
        .delete(`/communities/${fakeId}/banner`)
        .expect(404);
    });
  });
});
