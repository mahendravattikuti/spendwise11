import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { createResetToken, hashResetToken, SESSION_COOKIE } from '../services/authService.js';
import { createApp } from '../utils/app.js';

process.env.NODE_ENV = 'test';

const app = createApp();
const password = 'VintageSage#2026';
const secret = 'a-test-only-jwt-secret-with-more-than-thirty-two-characters';
const query = value => ({ select: vi.fn().mockResolvedValue(value) });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('authentication flow', () => {
  it('signs in, restores the session, and logs out', async () => {
    vi.stubEnv('JWT_SECRET', secret);
    const user = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Taylor User',
      email: 'taylor@example.com',
      passwordHash: await bcrypt.hash(password, 4),
      tokenVersion: 0
    };
    vi.spyOn(User, 'findOne').mockReturnValue(query(user));
    vi.spyOn(User, 'findById').mockImplementation(() => query(user));
    vi.spyOn(User, 'updateOne').mockImplementation(async (_filter, update) => {
      user.tokenVersion += update.$inc.tokenVersion;
      return { matchedCount: 1 };
    });

    const client = request.agent(app);
    const signIn = await client.post('/api/auth/login').send({ email: user.email, password });
    expect(signIn.status).toBe(200);
    expect(signIn.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(signIn.body.data.user).toEqual({ id: user._id.toString(), name: user.name, email: user.email });

    const restored = await client.get('/api/auth/me');
    expect(restored.body.data.user.email).toBe(user.email);

    const signOut = await client.post('/api/auth/logout');
    expect(signOut.status).toBe(200);
    const expired = await client.get('/api/auth/me');
    expect(expired.body.data.user).toBeNull();
  });

  it('changes the authenticated user password and rotates the session', async () => {
    vi.stubEnv('JWT_SECRET', secret);
    const user = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Taylor User',
      email: 'taylor@example.com',
      passwordHash: await bcrypt.hash(password, 4),
      tokenVersion: 0
    };
    const updatedUser = { ...user, tokenVersion: 1 };
    vi.spyOn(User, 'findById').mockImplementation(() => query(user));
    vi.spyOn(User, 'findOneAndUpdate').mockResolvedValue(updatedUser);
    const token = jwt.sign(
      { sub: user._id.toString(), ver: user.tokenVersion },
      secret,
      { expiresIn: '12h', issuer: 'spendwise' }
    );

    const response = await request(app)
      .post('/api/auth/change-password')
      .set('Cookie', `${SESSION_COOKIE}=${token}`)
      .send({ currentPassword: password, newPassword: 'AnotherVintage#2027' });

    expect(response.status).toBe(200);
    expect(response.headers['set-cookie'][0]).toContain(`${SESSION_COOKIE}=`);
    const rotated = response.headers['set-cookie'][0].split(';')[0].split('=')[1];
    expect(jwt.verify(rotated, secret, { issuer: 'spendwise' }).ver).toBe(1);
    expect(User.findOneAndUpdate).toHaveBeenCalled();
  });

  it('rejects a password change when the current password is incorrect', async () => {
    vi.stubEnv('JWT_SECRET', secret);
    const user = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Taylor User',
      email: 'taylor@example.com',
      passwordHash: await bcrypt.hash(password, 4),
      tokenVersion: 0
    };
    vi.spyOn(User, 'findById').mockImplementation(() => query(user));
    const update = vi.spyOn(User, 'findOneAndUpdate');
    const token = jwt.sign(
      { sub: user._id.toString(), ver: user.tokenVersion },
      secret,
      { expiresIn: '12h', issuer: 'spendwise' }
    );

    const response = await request(app)
      .post('/api/auth/change-password')
      .set('Cookie', `${SESSION_COOKIE}=${token}`)
      .send({ currentPassword: 'WrongPassword#2026', newPassword: 'AnotherVintage#2027' });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Current password is incorrect');
    expect(update).not.toHaveBeenCalled();
  });

  it('returns the same generic failure for an incorrect password', async () => {
    vi.stubEnv('JWT_SECRET', secret);
    const user = { passwordHash: await bcrypt.hash(password, 4) };
    vi.spyOn(User, 'findOne').mockReturnValue(query(user));
    const response = await request(app).post('/api/auth/login').send({
      email: 'taylor@example.com',
      password: 'WrongPassword#2026'
    });
    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Email or password is incorrect');
  });

  it('accepts a reset token once and rejects its reuse', async () => {
    const { token, tokenHash } = createResetToken();
    let consumed = false;
    vi.spyOn(User, 'findOneAndUpdate').mockImplementation(async (filter, update) => {
      expect(filter.resetTokenHash).toBe(tokenHash);
      expect(filter.resetTokenExpiresAt.$gt).toBeInstanceOf(Date);
      expect(update.$unset.resetTokenHash).toBe(1);
      if (consumed) return null;
      consumed = true;
      return { _id: new mongoose.Types.ObjectId() };
    });

    const firstUse = await request(app).post('/api/auth/reset-password').send({ token, password });
    expect(firstUse.status).toBe(200);
    expect(firstUse.body.success).toBe(true);

    const secondUse = await request(app).post('/api/auth/reset-password').send({ token, password });
    expect(secondUse.status).toBe(400);
  });

  it('rejects expired reset tokens', async () => {
    vi.spyOn(User, 'findOneAndUpdate').mockResolvedValue(null);
    const { token } = createResetToken();
    const response = await request(app).post('/api/auth/reset-password').send({ token, password });
    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/invalid or has expired/i);
  });

  it('does not report a reset email as sent when SMTP is not configured', async () => {
    for (const key of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM']) {
      vi.stubEnv(key, '');
    }
    const userLookup = vi.spyOn(User, 'findOne');
    const response = await request(app).post('/api/auth/forgot-password').send({ email: 'taylor@example.com' });
    expect(response.status).toBe(503);
    expect(response.body.message).toMatch(/not configured/i);
    expect(userLookup).not.toHaveBeenCalled();
  });

  it('treats an expired session as a signed-out session', async () => {
    vi.stubEnv('JWT_SECRET', secret);
    const expiredToken = jwt.sign(
      { sub: new mongoose.Types.ObjectId().toString(), ver: 0 },
      secret,
      { expiresIn: -1, issuer: 'spendwise' }
    );
    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${SESSION_COOKIE}=${expiredToken}`);
    expect(response.status).toBe(200);
    expect(response.body.data.user).toBeNull();
    expect(response.body.data.sessionExpired).toBe(true);
    expect(response.headers['set-cookie'][0]).toContain(`${SESSION_COOKIE}=;`);
  });
});
