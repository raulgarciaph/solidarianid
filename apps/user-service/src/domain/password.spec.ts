import { expect } from '@jest/globals';
import { Password } from './password';

describe('Password domain entity', () => {
  it('should create a Password entity with valid email', () => {
    const email = 'john.doe@example.com';

    const passwordResult = Password.create(email);

    expect(passwordResult.isRight()).toBe(true);
    if (passwordResult.isLeft()) {
      return;
    }
    const password = passwordResult.value;
    expect(password.email).toBe(email);
  });
});

describe('Getters', () => {
  it('should get email', () => {
    const email = 'test@example.com';
    const passwordResult = Password.create(email);
    if (passwordResult.isLeft()) {
      return;
    }
    const password = passwordResult.value;
    expect(password.email).toBe(email);
  });
});

describe('setPassword method', () => {
  let password: Password;

  beforeEach(() => {
    const passwordResult = Password.create('test@example.com');
    if (passwordResult.isLeft()) {
      throw new Error('Expected valid password email in test setup');
    }
    password = passwordResult.value;
  });

  it('should set password with valid plaintext', async () => {
    const result = await password.setPassword('validPassword123');
    expect(result.isRight()).toBe(true);
    if (result.isRight()) {
      expect(result.value).toBe(true);
    }
  });

  it('should fail to set password when already set', async () => {
    await password.setPassword('validPassword123');
    const result = await password.setPassword('anotherPassword456');
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toBe('Password is already set');
    }
  });

  it('should return Left when password is empty', async () => {
    const result = await password.setPassword('');
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toBe('Password is required');
    }
  });

  it('should return Left when password is only whitespace', async () => {
    const result = await password.setPassword('   ');
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toBe('Password is required');
    }
  });

  it('should return Left when password is too short', async () => {
    const result = await password.setPassword('short');
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toBe(
        'Password must be at least 8 characters long',
      );
    }
  });
});

describe('checkPassword method', () => {
  let password: Password;

  beforeEach(() => {
    const passwordResult = Password.create('test@example.com');
    if (passwordResult.isLeft()) {
      throw new Error('Expected valid password email in test setup');
    }
    password = passwordResult.value;
  });

  it('should return true for correct password', async () => {
    const plainText = 'validPassword123';
    await password.setPassword(plainText);
    const result = await password.checkPassword(plainText);
    expect(result).toBe(true);
  });

  it('should return false for incorrect password', async () => {
    await password.setPassword('validPassword123');
    const result = await password.checkPassword('wrongPassword456');
    expect(result).toBe(false);
  });

  it('should return false when no password is set', async () => {
    const result = await password.checkPassword('anyPassword123');
    expect(result).toBe(false);
  });
});

describe('validateEmail', () => {
  it('should fail when email is empty', () => {
    const result = Password.create('');
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toContain('Email format is invalid');
    }
  });

  it('should fail when email is only whitespace', () => {
    const result = Password.create('   ');
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toContain('Email format is invalid');
    }
  });

  it('should fail when email format is invalid', () => {
    const result = Password.create('invalid-email');
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toContain('Email format is invalid');
    }
  });
});
