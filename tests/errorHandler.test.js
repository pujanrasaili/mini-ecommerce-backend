import { describe, it, expect } from '@jest/globals';
import express from 'express';
import request from 'supertest';

import app from '../src/app.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { ValidationError } from '../src/utils/errors.js';

describe('HTTP error handling', () => {
  it('returns JSON for unknown routes', async () => {
    const response = await request(app)
      .get('/unknown-route')
      .expect(404);

    expect(response.body.message).toBe('Route not found');
    expect(response.body.success).toBe(false);
  });

  it('handles malformed JSON', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"invalid":')
      .expect(400);

    expect(response.body.message).toBe('Malformed JSON request');
  });

  it('rejects oversized request bodies', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ password: 'x'.repeat(20000) })
      .expect(413);

    expect(response.body.message).toBe('Request body is too large');
  });

  it('does not expose internal exception details', async () => {
    const testApp = express();

    testApp.get('/', () => {
      throw new Error('Private database information');
    });

    testApp.use(errorHandler);

    const response = await request(testApp).get('/').expect(500);

    expect(response.body.message).toBe('Internal server error');
    expect(response.text).not.toContain('Private database information');
  });

  it('preserves operational validation errors', async () => {
    const testApp = express();

    testApp.get('/', () => {
      throw new ValidationError('Invalid input');
    });

    testApp.use(errorHandler);

    const response = await request(testApp).get('/').expect(400);

    expect(response.body.message).toBe('Invalid input');
  });

  it('handles duplicate keys without assuming index metadata', async () => {
    const testApp = express();

    testApp.get('/', () => {
      const error = new Error('Duplicate key');
      error.code = 11000;
      throw error;
    });

    testApp.use(errorHandler);

    const response = await request(testApp).get('/').expect(409);

    expect(response.body.message).toBe('Record already exists');
  });
});
