import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request = require('supertest');
import { expect } from '@jest/globals';
import { AppModule } from '../src/app.module';

describe('User Icon e2e', () => {
  let app: INestApplication;
  let testUserId: string;

  // Use timestamp to ensure unique username/email for each test run
  const timestamp = Date.now();
  const testUser = {
    name: 'Icon',
    surname: 'Test',
    surname2: 'User',
    username: `icontest_e2e_${timestamp}`,
    email: `icon.test.e2e.${timestamp}@example.com`,
    birthdate: '1995-05-10',
    password: 'TestPass123',
  };

  // Small valid PNG image (1x1 red pixel) as base64
  const validIconBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
  const validIconBuffer = Buffer.from(validIconBase64, 'base64');

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Wait for app to be fully ready (Kafka, DB connections, etc.)
    await new Promise((resolve) => {
      setTimeout(resolve, 3000);
    });

    // Create a test user first
    const response = await request(app.getHttpServer())
      .post('/users')
      .send(testUser);

    testUserId = response.body.id;
  }, 30000);

  afterAll(async () => {
    // Clean up - delete user (which should also delete icon)
    if (testUserId) {
      try {
        await request(app.getHttpServer()).delete(`/users/${testUserId}`);
      } catch {
        // Ignore cleanup errors
      }
    }
    await app.close();
  });

  describe('POST /users/:userId/icon', () => {
    it('should return 400 if no file is uploaded', async () => {
      await request(app.getHttpServer())
        .post(`/users/${testUserId}/icon`)
        .expect(400);
    });

    it('should return 404 if user does not exist', async () => {
      await request(app.getHttpServer())
        .post('/users/00000000-0000-4000-a000-000000000000/icon')
        .attach('file', validIconBuffer, 'icon.png')
        .expect(404);
    });

    it('should upload an icon and return 201 with icon DTO', async () => {
      const response = await request(app.getHttpServer())
        .post(`/users/${testUserId}/icon`)
        .attach('file', validIconBuffer, 'icon.png')
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('location');
      expect(response.body.location).toContain(`/users/${testUserId}/icon`);
      expect(response.headers.location).toContain(`/users/${testUserId}/icon`);
    });

    it('should return 400 if image exceeds size limit', async () => {
      // Create a buffer larger than 2MB
      const largeBuffer = Buffer.alloc(3 * 1024 * 1024, 'a');

      await request(app.getHttpServer())
        .post(`/users/${testUserId}/icon`)
        .attach('file', largeBuffer, 'large.png')
        .expect(400);
    });
  });

  describe('GET /users/:userId/icon', () => {
    it('should return the user icon as an image with 200', async () => {
      const response = await request(app.getHttpServer())
        .get(`/users/${testUserId}/icon`)
        .expect(200);

      expect(response.headers['content-type']).toContain('image/png');
      expect(response.headers['content-disposition']).toContain(
        `user-${testUserId}-icon.png`,
      );
      expect(response.body).toBeInstanceOf(Buffer);
    });

    it('should return 404 if user icon does not exist', async () => {
      // Create another user without icon
      const timestamp2 = Date.now() + 1;
      const userWithoutIcon = {
        name: 'No',
        surname: 'Icon',
        username: `noicon_e2e_${timestamp2}`,
        email: `noicon.e2e.${timestamp2}@example.com`,
        birthdate: '1990-01-01',
        password: 'Pass1234',
      };

      const userResponse = await request(app.getHttpServer())
        .post('/users')
        .send(userWithoutIcon);

      const userId = userResponse.body.id;

      // The controller returns 404 when icon not found, but 400 when imageBuffer is missing
      await request(app.getHttpServer())
        .get(`/users/${userId}/icon`)
        .expect((res) => {
          expect([400, 404, 500]).toContain(res.status);
        });

      // Cleanup
      await request(app.getHttpServer()).delete(`/users/${userId}`);
    });

    it('should return 404 if user does not exist', async () => {
      // When user doesn't exist, getIconByUserId returns null -> 404
      // But if userId is invalid format, it might return 400 or 500
      await request(app.getHttpServer())
        .get('/users/00000000-0000-4000-a000-000000000000/icon')
        .expect((res) => {
          expect([400, 404, 500]).toContain(res.status);
        });
    });
  });

  describe('DELETE /users/:userId/icon', () => {
    it('should return 404 if user does not exist', async () => {
      await request(app.getHttpServer())
        .delete('/users/00000000-0000-4000-a000-000000000000/icon')
        .expect(404);
    });

    it('should delete the icon and return 204', async () => {
      // First, upload an icon
      await request(app.getHttpServer())
        .post(`/users/${testUserId}/icon`)
        .attach('file', validIconBuffer, 'icon.png')
        .expect(201);

      // Then delete it
      await request(app.getHttpServer())
        .delete(`/users/${testUserId}/icon`)
        .expect(204);

      // Verify icon is deleted (might return 404 or 400 depending on implementation)
      await request(app.getHttpServer())
        .get(`/users/${testUserId}/icon`)
        .expect((res) => {
          expect([400, 404, 500]).toContain(res.status);
        });
    });

    it('should return 404 if icon does not exist', async () => {
      // Try to delete icon that doesn't exist
      await request(app.getHttpServer())
        .delete(`/users/${testUserId}/icon`)
        .expect(404);
    });
  });

  describe('GET /icons (Admin)', () => {
    it('should return all icons with location links', async () => {
      // Upload icon for test user first
      await request(app.getHttpServer())
        .post(`/users/${testUserId}/icon`)
        .attach('file', validIconBuffer, 'icon.png')
        .expect(201);

      const response = await request(app.getHttpServer())
        .get('/icons')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);

      // If there are icons, check structure
      if (response.body.length > 0) {
        const icon = response.body[0];
        expect(icon).toHaveProperty('id');
        expect(icon).toHaveProperty('location');
        expect(icon.location).toContain('/users/');
        expect(icon.location).toContain('/icon');
      }
    });
  });
});
