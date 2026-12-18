import { Router } from 'express';
import {
  currentUser,
  changePassword,
  forgotPassword,
  login,
  logout,
  register,
  resetPassword,
  updateProfile
} from '../controllers/authController.js';
import { authRateLimit } from '../middleware/authRateLimit.js';
import { optionalAuth, requireAuth } from '../middleware/requireAuth.js';

const router = Router();
router.post('/register', authRateLimit, register);
router.post('/login', authRateLimit, login);
router.post('/logout', logout);
router.get('/me', optionalAuth, currentUser);
router.patch('/profile', requireAuth, updateProfile);
router.post('/change-password', authRateLimit, requireAuth, changePassword);
router.post('/forgot-password', authRateLimit, forgotPassword);
router.post('/reset-password', authRateLimit, resetPassword);

export default router;
