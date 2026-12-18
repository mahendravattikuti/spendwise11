import { describe, expect, it } from 'vitest';
import { createResetToken, hashResetToken, publicUser } from '../services/authService.js';
import { changePasswordSchema, passwordSchema, profileSchema } from '../validators/authValidator.js';

describe('authentication helpers', () => {
  it('creates reset tokens whose stored value is only a digest', () => {
    const { token, tokenHash } = createResetToken();
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(tokenHash).not.toBe(token);
    expect(hashResetToken(token)).toBe(tokenHash);
  });

  it('enforces every secure password requirement', () => {
    expect(passwordSchema.safeParse('VintageSage#2026').success).toBe(true);
    expect(passwordSchema.safeParse('vintagesage2026').success).toBe(false);
  });

  it('validates profile names and new passwords', () => {
    expect(profileSchema.safeParse({ name: ' Taylor User ' }).data.name).toBe('Taylor User');
    expect(profileSchema.safeParse({ name: 'T' }).success).toBe(false);
    expect(changePasswordSchema.safeParse({
      currentPassword: 'old-password',
      newPassword: 'VintageSage#2026'
    }).success).toBe(true);
    expect(changePasswordSchema.safeParse({
      currentPassword: 'old-password',
      newPassword: 'weak'
    }).success).toBe(false);
  });

  it('returns only public user fields', () => {
    const user = publicUser({
      _id: { toString: () => 'user-id' },
      name: 'Taylor User',
      email: 'taylor@example.com',
      passwordHash: 'not-public',
      resetTokenHash: 'not-public'
    });
    expect(user).toEqual({ id: 'user-id', name: 'Taylor User', email: 'taylor@example.com' });
  });
});
