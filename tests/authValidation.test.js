import { describe, it, expect } from '@jest/globals';
import express from 'express';
import request from 'supertest';

import {
  registerValidator,
  loginValidator,
  refreshTokenValidator,
  resetPasswordValidator,
  changePasswordValidator,
} from '../src/validators/authValidators.js';

const app = express();
app.use(express.json());

const success = (req, res) => res.sendStatus(200);

app.post('/register', registerValidator, success);
app.post('/login', loginValidator, success);
app.post('/refresh', refreshTokenValidator, success);
app.post('/reset', resetPasswordValidator, success);
app.post('/change', changePasswordValidator, success);

const valid = {
  email: 'test@example.com',
  name: 'Test User',
  password: 'SecurePass123!',
};

describe('Authentication input validation', () => {
  it.each([
    ['/register', { ...valid, email: 123 }],
    ['/register', { ...valid, password: ['SecurePass123!'] }],
    ['/register', { ...valid, name: {} }],
    ['/register', { ...valid, name: null }],
    ['/login', { ...valid, password: 12345678 }],
    ['/login', { ...valid, password: {} }],
    ['/refresh', { refreshToken: [] }],
    ['/refresh', { refreshToken: {} }],
  ])('rejects invalid field types on %s', async (route, data) => {
    await request(app).post(route).send(data).expect(400);
  });

  it.each([
    'Aa1!' + 'x'.repeat(69),
    'Aa1!' + '\u00e9'.repeat(35),
  ])('rejects oversized passwords', async password => {
    await request(app)
      .post('/register')
      .send({ ...valid, password })
      .expect(400);
  });

  it('accepts the 72-byte password boundary', async () => {
    await request(app)
      .post('/register')
      .send({ ...valid, password: 'Aa1!' + 'x'.repeat(68) })
      .expect(200);
  });

  it('rejects oversized replacement passwords', async () => {
    await request(app)
      .post('/change')
      .send({
        currentPassword: valid.password,
        newPassword: 'Aa1!' + 'x'.repeat(100),
      })
      .expect(400);
  });

  it('accepts valid registration data', async () => {
    await request(app)
      .post('/register')
      .send(valid)
      .expect(200);
  });
});
