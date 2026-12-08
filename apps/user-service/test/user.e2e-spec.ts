import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request = require('supertest');
import { expect } from '@jest/globals';
import { AppModule } from '../src/app.module';

describe('NestController User e2e', () => {
  let app: INestApplication;
  let createdUserId: string | null;

  // Use timestamp to ensure unique username/email for each test run
  const timestamp = Date.now();
  const testUser = {
    name: 'John',
    surname: 'Doe',
    surname2: 'Smith',
    username: 'johndoe_e2e',
    email: `john.doe.e2e.${timestamp}@example.com`,
    birthdate: '1990-01-15',
    password: 'SecurePass123',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Wait for app to be fully ready (Kafka, DB connections, etc.)
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }, 30000);

  afterAll(async () => {
    // Clean up created user if exists
    if (createdUserId) {
      try {
        await request(app.getHttpServer()).delete(`/users/${createdUserId}`);
      } catch {
        // Ignore cleanup errors
      }
    }
    await app.close();
  });

  describe('POST /users', () => {
    it('should return 400 if password is missing', async () => {
      const userWithoutPassword = {
        name: 'Test',
        surname: 'User',
        username: 'testuser_nopass',
        email: 'test.nopass@example.com',
        birthdate: '1990-01-15',
      };

      await request(app.getHttpServer())
        .post('/users')
        .send(userWithoutPassword)
        .expect(400);
    });

    it('should create a user and return 201 with user DTO', async () => {
      const response = await request(app.getHttpServer())
        .post('/users')
        .send(testUser)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe(testUser.name);
      expect(response.body.surname).toBe(testUser.surname);
      expect(response.body.surname2).toBe(testUser.surname2);
      expect(response.body.username).toBe(testUser.username);
      expect(response.body.email).toBe(testUser.email);
      expect(response.body.birthdate).toBe(
        new Date(testUser.birthdate).toISOString(),
      );
      expect(response.headers.location).toContain(`/users/${response.body.id}`);

      createdUserId = response.body.id;
    });

    it('should return 409 if username already exists', async () => {
      await request(app.getHttpServer())
        .post('/users')
        .send(testUser)
        .expect(409);
    });

    it('should return 409 if email already exists', async () => {
      const duplicateEmail = {
        ...testUser,
        username: 'different_username',
        email: testUser.email,
      };

      await request(app.getHttpServer())
        .post('/users')
        .send(duplicateEmail)
        .expect(409);
    });
  });

  describe('GET /users/:id', () => {
    it('should return user by id with 200', async () => {
      const response = await request(app.getHttpServer())
        .get(`/users/${createdUserId}`)
        .expect(200);

      expect(response.body.id).toBe(createdUserId);
      expect(response.body.name).toBe(testUser.name);
      expect(response.body.username).toBe(testUser.username);
      expect(response.body.email).toBe(testUser.email);
    });

    it('should return 404 if user does not exist', async () => {
      await request(app.getHttpServer())
        .get('/users/00000000-0000-4000-a000-000000000000')
        .expect(404);
    });
  });

  describe('GET /users/username/:username', () => {
    it('should return user by username with 200', async () => {
      const response = await request(app.getHttpServer())
        .get(`/users/username/${testUser.username}`)
        .expect(200);

      expect(response.body.id).toBe(createdUserId);
      expect(response.body.username).toBe(testUser.username);
      expect(response.body.email).toBe(testUser.email);
    });

    it('should return 404 if username does not exist', async () => {
      await request(app.getHttpServer())
        .get('/users/username/nonexistentuser')
        .expect(404);
    });
  });

  describe('GET /users', () => {
    it('should return all users with 200', async () => {
      const response = await request(app.getHttpServer())
        .get('/users')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);

      const user = response.body.find((u: any) => u.id === createdUserId);
      expect(user).toBeDefined();
      expect(user.username).toBe(testUser.username);
      expect(user.email).toBe(testUser.email);
      expect(user.location).toContain(`/users/${createdUserId}`);
    });
  });

  describe('PUT /users/:id', () => {
    it('should update a user and return 200 with updated user DTO', async () => {
      // Ensure user was created before attempting update
      if (!createdUserId) {
        throw new Error(
          'Test setup failed: createdUserId is null. User was not created in POST test.',
        );
      }

      // Verify user exists before update
      const checkResponse = await request(app.getHttpServer())
        .get(`/users/${createdUserId}`)
        .expect(200);

      expect(checkResponse.body.id).toBe(createdUserId);

      const updateData = {
        name: 'Jane',
        surname: 'Smith',
        surname2: 'Johnson',
        username: 'janesmith_updated',
        birthdate: testUser.birthdate,
        password: testUser.password, // Must match original password
      };

      const response = await request(app.getHttpServer())
        .put(`/users/${createdUserId}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body.id).toBe(createdUserId);
      expect(response.body.name).toBe(updateData.name);
      expect(response.body.surname).toBe(updateData.surname);
      expect(response.body.surname2).toBe(updateData.surname2);
      expect(response.body.username).toBe(updateData.username);
      expect(response.body.email).toBe(testUser.email); // Email doesn't change in update
      expect(response.body.birthdate).toBe(
        new Date(testUser.birthdate).toISOString(),
      );
      expect(response.headers.location).toContain(`/users/${createdUserId}`);
    });

    it('should return 404 if user does not exist', async () => {
      const updateData = {
        name: 'Test',
        surname: 'User',
        username: 'testuser',
        birthdate: testUser.birthdate,
        password: testUser.password,
      };

      await request(app.getHttpServer())
        .put('/users/00000000-0000-4000-a000-000000000000')
        .send(updateData)
        .expect(404);
    });

    it('should return 401 if password is invalid', async () => {
      // Ensure user was created before attempting update
      if (!createdUserId) {
        throw new Error(
          'Test setup failed: createdUserId is null. User was not created in POST test.',
        );
      }

      const updateData = {
        name: 'John',
        surname: 'Doe',
        username: 'johndoe',
        birthdate: testUser.birthdate,
        password: 'WrongPassword123',
      };

      await request(app.getHttpServer())
        .put(`/users/${createdUserId}`)
        .send(updateData)
        .expect(401);
    });
  });

  describe('DELETE /users/:id', () => {
    it('should return 404 if user does not exist', async () => {
      await request(app.getHttpServer())
        .delete('/users/00000000-0000-4000-a000-000000000000')
        .expect(404);
    });

    // This test MUST run last as it deletes the shared test user
    it('should delete a user and return 204', async () => {
      // Ensure user exists before deletion
      if (!createdUserId) {
        throw new Error(
          'Test setup failed: createdUserId is null. User was not created in POST test.',
        );
      }

      await request(app.getHttpServer())
        .delete(`/users/${createdUserId}`)
        .expect(204);

      // Verify user is deleted
      await request(app.getHttpServer())
        .get(`/users/${createdUserId}`)
        .expect(404);
    });
  });
});
