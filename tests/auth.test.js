import { jest, describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

jest.unstable_mockModule('../src/config/email.js', () => ({
  sendEmail: jest.fn().mockResolvedValue({}),
  sendVerificationEmail: jest.fn().mockResolvedValue({}),
  sendPasswordResetEmail: jest.fn().mockResolvedValue({}),
}));

const { default: app } = await import('../src/app.js');
import User from '../src/models/User.js';
import { generateAccessToken, generateRefreshToken } from '../src/utils/jwt.js';



describe('Auth API', () => {
  const server = app;
  let mongoServer;
  let testUser;
  let accessToken;
  let refreshToken;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri(), {
      dbName: 'auth-test',
    });
    await User.init();
  }, 120000);

  afterAll(async () => {
    try {
      await mongoose.disconnect();
    } finally {
      if (mongoServer) {
        await mongoServer.stop();
      }
    }
  });

  beforeEach(async () => {
    await User.deleteMany({});
    
    // Create test user
    testUser = await User.create({
      email: 'test@example.com',
      password: 'TestPass123!',
      name: 'Test User',
      isEmailVerified: true,
    });

    accessToken = generateAccessToken(testUser);
    refreshToken = generateRefreshToken(testUser);
    
    testUser.addRefreshToken(refreshToken, 'test-agent', '127.0.0.1');
    await testUser.save();
  });

  describe('Password hashing middleware', () => {
    it('stores a password hash instead of plaintext', async () => {
      const user = await User.findById(testUser._id)
        .select('+password');

      expect(user.password).not.toBe('TestPass123!');
      expect(await user.comparePassword('TestPass123!')).toBe(true);
      expect(await user.comparePassword('WrongPassword123!')).toBe(false);
    });

    it('does not rehash passwords during ordinary profile updates', async () => {
      const user = await User.findById(testUser._id)
        .select('+password');

      const originalHash = user.password;
      const originalVersion = user.credentialVersion;

      user.name = 'Updated User';
      await user.save();

      expect(user.password).toBe(originalHash);
      expect(user.credentialVersion).toBe(originalVersion);
    });
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const res = await request(server)
        .post('/api/auth/register')
        .send({
          email: 'newuser@example.com',
          password: 'SecurePass123!',
          name: 'New User',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('newuser@example.com');
      expect(res.body.data.user.name).toBe('New User');
      expect(res.body.data.user.isEmailVerified).toBe(false);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
    });

    it('should reject duplicate email', async () => {
      const res = await request(server)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'SecurePass123!',
          name: 'Test User',
        })
        .expect(409);

      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('already registered');
    });

    it('should validate password requirements', async () => {
      const res = await request(server)
        .post('/api/auth/register')
        .send({
          email: 'test2@example.com',
          password: 'weak',
          name: 'Test User',
        })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.errors).toBeDefined();
    });

    it('should validate email format', async () => {
      const res = await request(server)
        .post('/api/auth/register')
        .send({
          email: 'invalid-email',
          password: 'SecurePass123!',
          name: 'Test User',
        })
        .expect(400);

      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login with valid credentials', async () => {
      const res = await request(server)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'TestPass123!',
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('test@example.com');
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
    });

    it('should reject invalid password', async () => {
      const res = await request(server)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'WrongPass123!',
        })
        .expect(401);

      expect(res.body.success).toBe(false);
    });

    it('should reject non-existent user', async () => {
      const res = await request(server)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'TestPass123!',
        })
        .expect(401);

      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('should refresh access token with valid refresh token', async () => {
      const res = await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
      expect(res.body.data.refreshToken).not.toBe(refreshToken); // Token rotation
    });

    it('should reject invalid refresh token', async () => {
      const res = await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'invalid-token' })
        .expect(401);

      expect(res.body.success).toBe(false);
    });

    it('should detect token reuse', async () => {
      // Use the same refresh token twice
      await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(200);

      const res = await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(401);

      expect(res.body.success).toBe(false);
    });
  });

  describe('Protected routes', () => {
    it('should access profile with valid token', async () => {
      const res = await request(server)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('test@example.com');
    });

    it('should reject request without token', async () => {
      const res = await request(server)
        .get('/api/auth/profile')
        .expect(401);

      expect(res.body.success).toBe(false);
    });

    it('should reject request with invalid token', async () => {
      const res = await request(server)
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(res.body.success).toBe(false);
    });

    it('should logout and invalidate refresh token', async () => {
      const res = await request(server)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ refreshToken })
        .expect(200);

      expect(res.body.success).toBe(true);

      // Try to use the same refresh token
      const refreshRes = await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(401);

      expect(refreshRes.body.success).toBe(false);
    });

    it('should logout using a refresh token cookie', async () => {
      await request(server)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .set('Cookie', `refreshToken=${refreshToken}`)
        .send({})
        .expect(200);

      await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(401);
    });

    it('should logout from every device', async () => {
      const secondToken = generateRefreshToken(testUser);
      testUser.addRefreshToken(secondToken, 'second-device', '127.0.0.1');
      await testUser.save();

      await request(server)
        .post('/api/auth/logout-all')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const updatedUser = await User.findById(testUser._id)
        .select('+refreshTokens');

      expect(updatedUser.refreshTokens).toHaveLength(0);
    });

    it('should change password', async () => {
      const res = await request(server)
        .post('/api/auth/change-password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          currentPassword: 'TestPass123!',
          newPassword: 'NewSecurePass123!',
        })
        .expect(200);

      expect(res.body.success).toBe(true);

      // Old token should be invalidated
      const profileRes = await request(server)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(401);

      expect(profileRes.body.success).toBe(false);
    });
  });

  describe('Profile updates', () => {
    it('updates a display name without requiring a password', async () => {
      const response = await request(server)
        .patch('/api/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Updated Name' })
        .expect(200);

      expect(response.body.data.user.name).toBe('Updated Name');
    });

    it('requires a password when changing email', async () => {
      await request(server)
        .patch('/api/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ email: 'updated@example.com' })
        .expect(400);
    });

    it('rejects an incorrect current password', async () => {
      await request(server)
        .patch('/api/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          email: 'updated@example.com',
          currentPassword: 'WrongPassword123!',
        })
        .expect(401);
    });

    it('requires verification of the new email address', async () => {
      const { sendVerificationEmail } = await import('../src/config/email.js');

      sendVerificationEmail.mockClear();

      const response = await request(server)
        .patch('/api/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          email: 'updated@example.com',
          currentPassword: 'TestPass123!',
        })
        .expect(200);

      expect(response.body.data.user.email).toBe('updated@example.com');
      expect(response.body.data.user.isEmailVerified).toBe(false);

      expect(sendVerificationEmail).toHaveBeenCalledWith(
        'updated@example.com',
        expect.any(String)
      );
    });

    it('invalidates recovery tokens associated with the old email', async () => {
      const oldVerificationToken = testUser.generateEmailVerificationToken();
      const oldResetToken = testUser.generatePasswordResetToken();
      await testUser.save();

      await request(server)
        .patch('/api/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          email: 'updated@example.com',
          currentPassword: 'TestPass123!',
        })
        .expect(200);

      await request(server)
        .post('/api/auth/verify-email')
        .send({ token: oldVerificationToken })
        .expect(400);

      await request(server)
        .post('/api/auth/reset-password')
        .send({
          token: oldResetToken,
          password: 'NewPassword123!',
        })
        .expect(400);
    });
  });

  describe('Session management', () => {
    it('lists sessions without exposing refresh tokens', async () => {
      const response = await request(server)
        .get('/api/auth/sessions')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.data.sessions).toHaveLength(1);

      const session = response.body.data.sessions[0];

      expect(session.id).toMatch(/^[a-f0-9]{24}$/);
      expect(session.token).toBeUndefined();
      expect(session.userAgent).toBe('test-agent');
    });

    it('revokes an individual session', async () => {
      const secondToken = generateRefreshToken(testUser);
      testUser.addRefreshToken(secondToken, 'second-device', '127.0.0.1');
      await testUser.save();

      const sessionId = testUser.refreshTokens[0]._id.toString();

      await request(server)
        .delete('/api/auth/sessions')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ sessionId })
        .expect(200);

      const updated = await User.findById(testUser._id)
        .select('+refreshTokens');

      expect(updated.refreshTokens).toHaveLength(1);
      expect(updated.refreshTokens[0].token).toBe(secondToken);
    });

    it('rejects malformed session IDs', async () => {
      await request(server)
        .delete('/api/auth/sessions')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ sessionId: 'invalid' })
        .expect(400);
    });

    it('rejects unknown sessions', async () => {
      await request(server)
        .delete('/api/auth/sessions')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ sessionId: new mongoose.Types.ObjectId().toString() })
        .expect(404);
    });

    it('cannot revoke another account session', async () => {
      const otherUser = await User.create({
        email: 'other@example.com',
        name: 'Other User',
        password: 'SecurePass123!',
      });

      otherUser.addRefreshToken(generateRefreshToken(otherUser), 'other-device', '127.0.0.1');
      await otherUser.save();

      await request(server)
        .delete('/api/auth/sessions')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ sessionId: otherUser.refreshTokens[0]._id.toString() })
        .expect(404);

      const updated = await User.findById(otherUser._id)
        .select('+refreshTokens');

      expect(updated.refreshTokens).toHaveLength(1);
    });
  });

  describe('Email verification', () => {
    it('should verify email with valid token', async () => {
      const unverifiedUser = await User.create({
        email: 'unverified@example.com',
        password: 'TestPass123!',
        name: 'Unverified User',
        isEmailVerified: false,
      });

      const token = unverifiedUser.generateEmailVerificationToken();
      await unverifiedUser.save();

      const res = await request(server)
        .post('/api/auth/verify-email')
        .send({ token })
        .expect(200);

      expect(res.body.success).toBe(true);

      const updatedUser = await User.findById(unverifiedUser._id);
      expect(updatedUser.isEmailVerified).toBe(true);
    });

    it('should reject invalid verification token', async () => {
      const res = await request(server)
        .post('/api/auth/verify-email')
        .send({ token: 'invalid-uuid-token' })
        .expect(400);

      expect(res.body.success).toBe(false);
    });
  });

  describe('Account recovery privacy', () => {
    it('returns identical password recovery responses for known and unknown accounts', async () => {
      const known = await request(server)
        .post('/api/auth/forgot-password')
        .send({ email: testUser.email })
        .expect(200);

      const unknown = await request(server)
        .post('/api/auth/forgot-password')
        .send({ email: 'unknown@example.com' })
        .expect(200);

      expect(known.body).toEqual(unknown.body);
    });

    it('does not disclose email verification status', async () => {
      const verified = await request(server)
        .post('/api/auth/resend-verification')
        .send({ email: testUser.email })
        .expect(200);

      const unknown = await request(server)
        .post('/api/auth/resend-verification')
        .send({ email: 'unknown@example.com' })
        .expect(200);

      expect(verified.body).toEqual(unknown.body);

      testUser.isEmailVerified = false;
      await testUser.save();

      const unverified = await request(server)
        .post('/api/auth/resend-verification')
        .send({ email: testUser.email })
        .expect(200);

      expect(unverified.body).toEqual(unknown.body);
    });

    it('returns a generic response when password recovery email fails', async () => {
      const { sendPasswordResetEmail } = await import('../src/config/email.js');

      sendPasswordResetEmail.mockRejectedValueOnce(new Error('SMTP unavailable'));

      const response = await request(server)
        .post('/api/auth/forgot-password')
        .send({ email: testUser.email })
        .expect(200);

      const unknown = await request(server)
        .post('/api/auth/forgot-password')
        .send({ email: 'unknown@example.com' })
        .expect(200);

      expect(response.body).toEqual(unknown.body);
    });

    it('returns a generic response when verification email fails', async () => {
      const { sendVerificationEmail } = await import('../src/config/email.js');

      testUser.isEmailVerified = false;
      await testUser.save();

      sendVerificationEmail.mockRejectedValueOnce(new Error('SMTP unavailable'));

      const response = await request(server)
        .post('/api/auth/resend-verification')
        .send({ email: testUser.email })
        .expect(200);

      const unknown = await request(server)
        .post('/api/auth/resend-verification')
        .send({ email: 'unknown@example.com' })
        .expect(200);

      expect(response.body).toEqual(unknown.body);
    });
  });

  describe('Password reset', () => {
    it('should request password reset', async () => {
      const res = await request(server)
        .post('/api/auth/forgot-password')
        .send({ email: 'test@example.com' })
        .expect(200);

      expect(res.body.success).toBe(true);
    });

    it('should not reveal if email exists', async () => {
      const res = await request(server)
        .post('/api/auth/forgot-password')
        .send({ email: 'nonexistent@example.com' })
        .expect(200);

      expect(res.body.success).toBe(true);
    });

    it('should revoke old credentials after password reset', async () => {
      const user = await User.findById(testUser._id);
      const token = user.generatePasswordResetToken();
      await user.save();

      await request(server)
        .post('/api/auth/reset-password')
        .send({
          token,
          password: 'NewResetPass123!',
        })
        .expect(200);

      await request(server)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(401);

      await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(401);

      const login = await request(server)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'NewResetPass123!',
        })
        .expect(200);

      await request(server)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${login.body.data.accessToken}`)
        .expect(200);
    });

    it('should reset password with valid token', async () => {
      const user = await User.findOne({ email: 'test@example.com' });
      const token = user.generatePasswordResetToken();
      await user.save();

      const res = await request(server)
        .post('/api/auth/reset-password')
        .send({
          token,
          password: 'NewResetPass123!',
        })
        .expect(200);

      expect(res.body.success).toBe(true);

      // Verify new password works
      const loginRes = await request(server)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'NewResetPass123!',
        })
        .expect(200);

      expect(loginRes.body.success).toBe(true);
    });
  });
});