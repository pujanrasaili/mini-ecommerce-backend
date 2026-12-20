import {
  describe, it, expect, jest, beforeEach, afterEach,
} from '@jest/globals';

import nodemailer from 'nodemailer';

import {
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
} from '../src/config/email.js';

const createTransport = nodemailer.createTransport.bind(nodemailer);

describe('Email generation', () => {
  beforeEach(() => {
    process.env.EMAIL_FROM = 'sender@example.com';

    jest.spyOn(nodemailer, 'createTransport').mockImplementation(
      () => createTransport({ jsonTransport: true })
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('generates an email without connecting to SMTP', async () => {
    const result = await sendEmail({
      to: 'recipient@example.com',
      subject: 'Test email',
      text: 'Test message',
    });

    const message = JSON.parse(result.message.toString());

    expect(message.subject).toBe('Test email');
    expect(message.text).toBe('Test message');
    expect(message.to[0].address).toBe('recipient@example.com');
  });

  it('generates a verification email with the expected URL', async () => {
    const result = await sendVerificationEmail(
      'recipient@example.com',
      'verification-token'
    );

    const message = JSON.parse(result.message.toString());

    expect(message.subject).toBe('Verify Your Email Address');
    expect(message.html).toContain(
      'http://localhost:5173/verify-email?token=verification-token'
    );
  });

  it('generates a password reset email with the expected URL', async () => {
    const result = await sendPasswordResetEmail(
      'recipient@example.com',
      'reset-token'
    );

    const message = JSON.parse(result.message.toString());

    expect(message.subject).toBe('Password Reset Request');
    expect(message.html).toContain(
      'http://localhost:5173/reset-password?token=reset-token'
    );
  });

  it('handles email delivery failures', async () => {
    nodemailer.createTransport.mockReturnValue({
      sendMail: jest.fn().mockRejectedValue(new Error('SMTP unavailable')),
    });

    await expect(sendEmail({
      to: 'recipient@example.com',
      subject: 'Test failure',
      text: 'Test message',
    })).rejects.toThrow('Failed to send email');
  });
});
