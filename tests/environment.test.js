import { describe, it, expect } from '@jest/globals';
import { validateEnvironment } from '../src/config/environment.js';

const valid = {
  MONGODB_URI: 'mongodb://127.0.0.1:27017/test',
  JWT_SECRET: 'a'.repeat(64),
  JWT_REFRESH_SECRET: 'b'.repeat(64),
};

describe('Environment configuration', () => {
  it('accepts valid configuration', () => {
    expect(validateEnvironment(valid)).toEqual({ port: 8000 });
  });

  it('accepts a custom port', () => {
    expect(validateEnvironment({
      ...valid, PORT: '3000',
    }).port).toBe(3000);
  });

  it.each(['abc', '0', '-1', '65536', '1.5'])(
    'rejects invalid port %s',
    PORT => {
      expect(() => validateEnvironment({
        ...valid, PORT,
      })).toThrow('PORT');
    }
  );

  it('rejects a missing database URI', () => {
    expect(() => validateEnvironment({
      ...valid, MONGODB_URI: '',
    })).toThrow('MONGODB_URI');
  });

  it('rejects an invalid database URI', () => {
    expect(() => validateEnvironment({
      ...valid, MONGODB_URI: 'https://example.com',
    })).toThrow('MONGODB_URI');
  });

  it.each(['JWT_SECRET', 'JWT_REFRESH_SECRET'])(
    'rejects weak %s values',
    key => {
      expect(() => validateEnvironment({
        ...valid, [key]: 'short',
      })).toThrow(key);
    }
  );

  it('rejects identical JWT secrets', () => {
    expect(() => validateEnvironment({
      ...valid, JWT_REFRESH_SECRET: valid.JWT_SECRET,
    })).toThrow('must be different');
  });
});
