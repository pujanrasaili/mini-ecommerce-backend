import { describe, it, expect } from '@jest/globals';
import User from '../src/models/User.js';

describe('User account retention', () => {
  it('does not define any TTL indexes on user documents', () => {
    const ttlIndexes = User.schema.indexes().filter(
      ([, options]) => options.expireAfterSeconds !== undefined
    );

    expect(ttlIndexes).toHaveLength(0);
  });

  it('retains session creation timestamps', () => {
    const user = new User({
      name: 'Test User',
      email: 'test@example.com',
      password: 'TestPassword123!',
    });

    user.addRefreshToken('test-token', 'test-agent', '127.0.0.1');

    expect(user.refreshTokens[0].createdAt).toBeInstanceOf(Date);
  });
});
