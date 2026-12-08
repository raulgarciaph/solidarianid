import { expect } from '@jest/globals';
import { Email } from '../domain/email';
import { Name } from '../domain/name';
import { User } from '../domain/user';

describe('User domain entity', () => {
  it('should create a User entity with valid properties', () => {
    const userResult = User.create(
      'John',
      'Doe',
      'john.doe@example.com',
      new Date('1990-01-01'),
      'johndoeexample',
      'Smith',
    );

    expect(userResult.isRight()).toBe(true);

    if (userResult.isLeft()) {
      return;
    }

    const user = userResult.value;
    expect(user).toBeDefined();
    expect(user.name).toBe('John');
    expect(user.surname).toBe('Doe');
    expect(user.surname2).toBe('Smith');
    expect(user.email).toBe('john.doe@example.com');
    expect(user.birthdate).toEqual(new Date('1990-01-01'));
    expect(user.username).toBe('johndoeexample');
  });
});

describe('Getters', () => {
  it('should get userIconUrl when set', () => {
    const userResult = User.create(
      'John',
      'Doe',
      'john@example.com',
      new Date('1990-01-01'),
      'johndoeexample',
      undefined,
      'https://example.com/icon.png',
    );
    if (userResult.isRight()) {
      expect(userResult.value.userIconUrl).toBe('https://example.com/icon.png');
    }
  });

  it('should get undefined for userIconUrl when not set', () => {
    const userResult = User.create(
      'John',
      'Doe',
      'john@example.com',
      new Date('1990-01-01'),
      'johndoeexample',
    );
    if (userResult.isRight()) {
      expect(userResult.value.userIconUrl).toBeUndefined();
    }
  });
});

describe('Setters', () => {
  let user: User;

  beforeEach(() => {
    const userResult = User.create(
      'John',
      'Doe',
      'john@example.com',
      new Date('1990-01-01'),
      'johndoeexample',
      'Smith',
    );
    if (userResult.isLeft()) {
      throw new Error('Expected valid user properties in test setup');
    }
    user = userResult.value!;
  });

  it('should update name', () => {
    const nameResult = Name.create('Jane', 'Doe', 'Smith');
    expect(nameResult.isLeft()).toBe(false);

    if (nameResult.isLeft()) {
      return;
    }

    user.name = nameResult.value;
    expect(user.name).toBe('Jane');
    expect(user.surname).toBe('Doe');
    expect(user.surname2).toBe('Smith');
  });

  it('should update email with Email value object', () => {
    const emailResult = Email.create('jane@example.com');
    expect(emailResult.isLeft()).toBe(false);

    if (emailResult.isLeft()) {
      return;
    }

    user.email = emailResult.value;
    expect(user.email).toBe('jane@example.com');
  });

  it('should update username with valid value', () => {
    user.username = 'janedoeexample';
    expect(user.username).toBe('janedoeexample');
  });

  it('should throw error when setting username to empty string', () => {
    expect(() => {
      user.username = '';
    }).toThrow('Username is required');
  });

  it('should throw error when setting username to whitespace', () => {
    expect(() => {
      user.username = '   ';
    }).toThrow('Username is required');
  });

  it('should update birthdate with valid value', () => {
    const newDate = new Date('2000-01-01');
    user.birthdate = newDate;
    expect(user.birthdate).toEqual(newDate);
  });

  it('should throw error when setting birthdate to null', () => {
    expect(() => {
      user.birthdate = null as any;
    }).toThrow('Birthdate is required');
  });

  it('should throw error when setting birthdate to undefined', () => {
    expect(() => {
      user.birthdate = undefined as any;
    }).toThrow('Birthdate is required');
  });

  it('should update userIconUrl with valid value', () => {
    user.userIconUrl = 'https://example.com/new-icon.png';
    expect(user.userIconUrl).toBe('https://example.com/new-icon.png');
  });

  it('should set userIconUrl to undefined', () => {
    user.userIconUrl = undefined;
    expect(user.userIconUrl).toBeUndefined();
  });
});

describe('Create validations', () => {
  it('should fail when name is empty', () => {
    const result = User.create(
      '',
      'Doe',
      'john@example.com',
      new Date('1990-01-01'),
      'johndoeexample',
    );
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toContain('Name format is invalid');
    }
  });

  it('should fail when surname is empty', () => {
    const result = User.create(
      'John',
      '',
      'john@example.com',
      new Date('1990-01-01'),
      'johndoeexample',
    );
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toContain('Name format is invalid');
    }
  });

  it('should fail when surname2 is an empty string', () => {
    const result = User.create(
      'John',
      'Doe',
      'john@example.com',
      new Date('1990-01-01'),
      'johndoeexample',
      '',
    );
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toContain('Name format is invalid');
    }
  });

  it('should fail when email is empty', () => {
    const result = User.create(
      'John',
      'Doe',
      '',
      new Date('1990-01-01'),
      'johndoeexample',
    );
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toContain('Email format is invalid');
    }
  });

  it('should fail when email format is invalid', () => {
    const result = User.create(
      'John',
      'Doe',
      'invalid-email',
      new Date('1990-01-01'),
      'johndoeexample',
    );
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toContain('Email format is invalid');
    }
  });

  it('should fail when username is empty', () => {
    const result = User.create(
      'John',
      'Doe',
      'john@example.com',
      new Date('1990-01-01'),
      '',
    );
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toContain('Username is required');
    }
  });

  it('should fail when username format is invalid', () => {
    const result = User.create(
      'John',
      'Doe',
      'john@example.com',
      new Date('1990-01-01'),
      '_johndoe_',
    );
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toContain('Username format is invalid');
    }
  });

  it('should fail when birthdate is null', () => {
    const result = User.create(
      'John',
      'Doe',
      'john@example.com',
      null as any,
      'johndoeexample',
    );
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toContain('Birthdate is required');
    }
  });

  it('should fail when name format is invalid', () => {
    const result = User.create(
      'John123@#',
      'Doe',
      'john@example.com',
      new Date('1990-01-01'),
      'johndoeexample',
    );
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toContain('Name format is invalid');
    }
  });

  it('should fail when surname format is invalid', () => {
    const result = User.create(
      'John',
      'Doe123@#',
      'john@example.com',
      new Date('1990-01-01'),
      'johndoeexample',
    );
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toContain('Name format is invalid');
    }
  });

  it('should fail when surname2 format is invalid', () => {
    const result = User.create(
      'John',
      'Doe',
      'john@example.com',
      new Date('1990-01-01'),
      'johndoeexample',
      'Smith123@#',
    );
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toContain('Name format is invalid');
    }
  });
});
