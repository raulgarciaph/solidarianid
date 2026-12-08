import { expect } from '@jest/globals';
import { UserIcon } from './userIcon';
import { UniqueEntityID } from '@app/shared';

describe('UserIcon domain entity', () => {
  const validBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='; // 1x1 transparent PNG
  const validBuffer = Buffer.from(validBase64, 'base64');
  const validUserId = UniqueEntityID.create();

  it('should create a UserIcon without image buffer', () => {
    const userIconResult = UserIcon.create(validUserId);

    expect(userIconResult.isRight()).toBe(true);
    if (userIconResult.isLeft()) {
      throw new Error('Expected Right result in test');
    }
    const userIcon = userIconResult.value;
    expect(userIcon.userId).toBe(validUserId.value);
    expect(userIcon.imageBuffer).toBeUndefined();
  });

  it('should create a UserIcon with valid image buffer', () => {
    const userIconResult = UserIcon.create(validUserId, validBuffer);

    expect(userIconResult.isRight()).toBe(true);
    if (userIconResult.isLeft()) {
      throw new Error('Expected Right result in test');
    }
    const userIcon = userIconResult.value;
    expect(userIcon.userId).toBe(validUserId.value);
    expect(userIcon.imageBuffer).toEqual(validBuffer);
  });

  it('should fail to create UserIcon with invalid buffer type', () => {
    const result = UserIcon.create(validUserId, 'not a buffer' as any);
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toBe('Invalid image buffer format');
    }
  });
});

describe('Getters', () => {
  const validUserId = UniqueEntityID.create();
  const validBase64 = 'VGhpcyBpcyBhIHRlc3Q='; // "This is a test" in base64
  const validBuffer = Buffer.from(validBase64, 'base64');

  it('should get userId', () => {
    const userIconResult = UserIcon.create(validUserId);
    if (userIconResult.isLeft()) {
      throw new Error('Expected Right result in test');
    }
    const userIcon = userIconResult.value;
    expect(userIcon.userId).toBe(validUserId.value);
  });

  it('should get imageBuffer when set', () => {
    const userIconResult = UserIcon.create(validUserId, validBuffer);
    if (userIconResult.isLeft()) {
      throw new Error('Expected Right result in test');
    }
    const userIcon = userIconResult.value;
    expect(userIcon.imageBuffer).toEqual(validBuffer);
  });

  it('should get undefined imageBuffer when not set', () => {
    const userIconResult = UserIcon.create(validUserId);
    if (userIconResult.isLeft()) {
      throw new Error('Expected Right result in test');
    }
    const userIcon = userIconResult.value;
    expect(userIcon.imageBuffer).toBeUndefined();
  });
});

describe('setImageBuffer method', () => {
  let userIcon: UserIcon;
  const validUserId = UniqueEntityID.create();
  const validBase64 = 'SGVsbG8gV29ybGQ='; // "Hello World" in base64
  const validBuffer = Buffer.from(validBase64, 'base64');

  beforeEach(() => {
    const userIconResult = UserIcon.create(validUserId);
    if (userIconResult.isLeft()) {
      throw new Error('Expected Right result in test setup');
    }
    userIcon = userIconResult.value;
  });

  it('should set valid image buffer', () => {
    const result = userIcon.setImageBuffer(validBuffer);
    expect(result.isRight()).toBe(true);
    expect(userIcon.imageBuffer).toEqual(validBuffer);
  });

  it('should update existing image buffer', () => {
    const newBase64 = 'TmV3IEltYWdl'; // "New Image" in base64
    const newBuffer = Buffer.from(newBase64, 'base64');
    userIcon.setImageBuffer(validBuffer);
    const result = userIcon.setImageBuffer(newBuffer);
    expect(result.isRight()).toBe(true);
    expect(userIcon.imageBuffer).toEqual(newBuffer);
  });

  it('should fail when image buffer is null', () => {
    const result = userIcon.setImageBuffer(null as any);
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toBe('Image buffer is required');
    }
  });

  it('should fail when image buffer is not a Buffer', () => {
    const result = userIcon.setImageBuffer('not a buffer' as any);
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toBe('Invalid image buffer format');
    }
  });

  it('should fail when image size exceeds 2MB limit', () => {
    const largeBuffer = generateBuffer(2100); // 2.1 MB
    const result = userIcon.setImageBuffer(largeBuffer);
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toBe('Image size exceeds 2 MB limit');
    }
  });

  it('should fail image at exactly 2MB', () => {
    const bufferAt2MB = generateBuffer(2048); // 2 MB
    const result = userIcon.setImageBuffer(bufferAt2MB);
    expect(result.isLeft()).toBe(true);
    if (result.isLeft()) {
      expect(result.value.errorMessage).toBe('Image size exceeds 2 MB limit');
    }
  });
});

// Helper function to generate buffers of specific sizes
const generateBuffer = (sizeInKB: number): Buffer => {
  const bytesNeeded = sizeInKB * 1024;
  return Buffer.alloc(bytesNeeded, 0);
};
