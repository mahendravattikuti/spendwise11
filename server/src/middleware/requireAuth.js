import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { requireJwtSecret, SESSION_COOKIE, sessionCookieClearOptions } from '../services/authService.js';

const readSessionUser = async (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) {
    req.sessionExpired = false;
    return null;
  }

  let payload;
  try {
    payload = jwt.verify(token, requireJwtSecret(), { issuer: 'spendwise' });
  } catch (error) {
    if (error.statusCode) throw error;
    req.sessionExpired = true;
    res.clearCookie(SESSION_COOKIE, sessionCookieClearOptions());
    return null;
  }

  if (typeof payload.sub !== 'string' || !Number.isInteger(payload.ver)) {
    req.sessionExpired = true;
    res.clearCookie(SESSION_COOKIE, sessionCookieClearOptions());
    return null;
  }
  const user = await User.findById(payload.sub).select('_id name email tokenVersion');
  if (!user || user.tokenVersion !== payload.ver) {
    req.sessionExpired = true;
    res.clearCookie(SESSION_COOKIE, sessionCookieClearOptions());
    return null;
  }
  req.sessionExpired = false;
  return user;
};

export const optionalAuth = async (req, res, next) => {
  try {
    req.user = await readSessionUser(req, res);
    next();
  } catch (error) {
    next(error);
  }
};

export const requireAuth = async (req, res, next) => {
  try {
    req.user = await readSessionUser(req, res);
    if (!req.user) return res.status(401).json({ success: false, message: 'Your session has expired. Please sign in again.' });
    next();
  } catch (error) {
    next(error);
  }
};
