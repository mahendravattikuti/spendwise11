import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

export const SESSION_COOKIE = 'spendwise_session';
export const SESSION_MAX_AGE = 12 * 60 * 60 * 1000;

export const requireJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    const error = new Error('Authentication is not configured. Set JWT_SECRET to a random value of at least 32 characters.');
    error.statusCode = 503;
    throw error;
  }
  return secret;
};

export const createSessionToken = user => jwt.sign(
  { sub: user._id.toString(), ver: user.tokenVersion },
  requireJwtSecret(),
  { expiresIn: '12h', issuer: 'spendwise' }
);

export const sessionCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
  maxAge: SESSION_MAX_AGE
});

export const sessionCookieClearOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/'
});

export const publicUser = user => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email
});

export const createResetToken = () => {
  const token = crypto.randomBytes(32).toString('hex');
  return {
    token,
    tokenHash: crypto.createHash('sha256').update(token).digest('hex')
  };
};

export const hashResetToken = token => crypto.createHash('sha256').update(token).digest('hex');

export const getResetMailer = async () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !SMTP_FROM) return null;

  const nodemailer = await import('nodemailer');
  return nodemailer.default.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: process.env.SMTP_SECURE === 'true' || Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
};

export const sendPasswordResetEmail = async (mailer, email, token) => {
  const baseUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const resetUrl = new URL('/reset-password', baseUrl);
  resetUrl.hash = new URLSearchParams({ token }).toString();
  await mailer.sendMail({
    from: process.env.SMTP_FROM,
    to: email,
    subject: 'Reset your SpendWise password',
    text: `Use this link to reset your SpendWise password. It expires in one hour: ${resetUrl.toString()}`,
    html: `<p>Use the link below to reset your SpendWise password. It expires in one hour.</p><p><a href="${resetUrl.toString()}">Reset password</a></p>`
  });
};
