import { describe, it, expect, afterEach } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../src/app.js';

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
});

describe('Health checks and rate limiting', () => {
  it('returns a successful health response', async () => {
    const response = await request(createApp())
      .get('/health')
      .expect(200);

    expect(response.body.success).toBe(true);
  });

  it('returns unavailable when the database is disconnected', async () => {
    const response = await request(createApp())
      .get('/ready')
      .expect(503);

    expect(response.body.success).toBe(false);
  });

  it('does not rate limit health checks', async () => {
    process.env.RATE_LIMIT_MAX_REQUESTS = '1';

    const app = createApp();

    await request(app).get('/missing').expect(404);
    await request(app).get('/missing').expect(429);

    for (let i = 0; i < 3; i++) {
      await request(app).get('/health').expect(200);
    }
  });

  it('limits repeated authentication requests', async () => {
    process.env.RATE_LIMIT_MAX_REQUESTS = '100';
    process.env.AUTH_RATE_LIMIT_MAX = '1';

    const app = createApp();

    await request(app)
      .post('/api/auth/login')
      .send({})
      .expect(400);

    await request(app)
      .post('/api/auth/login')
      .send({})
      .expect(429);
  });

  it('does not trust reverse proxies by default', () => {
    delete process.env.TRUST_PROXY_HOPS;

    expect(createApp().get('trust proxy')).toBe(false);
  });

  it('supports explicitly configured reverse proxies', () => {
    process.env.TRUST_PROXY_HOPS = '1';

    expect(createApp().get('trust proxy')).toBe(1);
  });

  it('rejects invalid proxy configuration', () => {
    process.env.TRUST_PROXY_HOPS = 'invalid';

    expect(() => createApp()).toThrow('TRUST_PROXY_HOPS');
  });
});
