import { describe, it, expect } from '@jest/globals';
import User from '../src/models/User.js';

describe('User schema indexes', () => {
  it('declares exactly one email index', () => {
    const indexes = User.schema.indexes().filter(
      ([fields]) => fields.email === 1
    );

    expect(indexes).toHaveLength(1);
  });

  it('preserves the unique email constraint', () => {
    const index = User.schema.indexes().find(
      ([fields]) => fields.email === 1
    );

    expect(index[1].unique).toBe(true);
  });
});
