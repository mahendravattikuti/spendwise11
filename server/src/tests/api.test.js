import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../utils/app.js';
import { categorizeTransaction } from '../services/categorizationService.js';

process.env.NODE_ENV = 'test';

describe('SpendWise API', () => {
  const app = createApp();

  it('returns a healthy status', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });

  it('protects transactions from unauthenticated requests', async () => {
    const response = await request(app).post('/api/transactions').send({
      title: 'Test expense',
      amount: 10,
      type: 'expense',
      category: 'Food',
      date: '2026-12-18'
    });
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('protects analytics from unauthenticated requests', async () => {
    const response = await request(app).get('/api/analytics/overview');
    expect(response.status).toBe(401);
  });

  it('protects account profile and password changes from unauthenticated requests', async () => {
    const profile = await request(app).patch('/api/auth/profile').send({ name: 'Taylor User' });
    const password = await request(app).post('/api/auth/change-password').send({
      currentPassword: 'old-password',
      newPassword: 'VintageSage#2026'
    });
    expect(profile.status).toBe(401);
    expect(password.status).toBe(401);
  });

  it('validates weak registration passwords before database access', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Taylor User',
      email: 'taylor@example.com',
      password: 'short'
    });
    expect(response.status).toBe(400);
  });

  it('validates login email before database access', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'not-an-email',
      password: 'anything'
    });
    expect(response.status).toBe(400);
  });

  it('validates password-reset email before database access', async () => {
    const response = await request(app).post('/api/auth/forgot-password').send({ email: 'not-an-email' });
    expect(response.status).toBe(400);
  });

  it('returns an empty session for an unauthenticated visitor', async () => {
    const response = await request(app).get('/api/auth/me');
    expect(response.status).toBe(200);
    expect(response.body.data.user).toBeNull();
    expect(response.body.data.sessionExpired).toBe(false);
  });

  it('rejects malformed reset tokens before database access', async () => {
    const response = await request(app).post('/api/auth/reset-password').send({
      token: 'not-a-reset-token',
      password: 'VintageSage#2026'
    });
    expect(response.status).toBe(400);
  });
});

describe('categorization', () => {
  it('matches common merchant keywords case-insensitively', () => {
    expect(categorizeTransaction('Swiggy order', 'Food delivery')).toBe('Food');
    expect(categorizeTransaction('UBER RIDE', '')).toBe('Transport');
  });

  it('returns Other when no rule matches', () => {
    expect(categorizeTransaction('Local stationery shop', '')).toBe('Other');
  });
});
