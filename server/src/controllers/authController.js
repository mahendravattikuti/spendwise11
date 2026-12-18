import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import {
  createResetToken,
  createSessionToken,
  getResetMailer,
  hashResetToken,
  publicUser,
  requireJwtSecret,
  sendPasswordResetEmail,
  SESSION_COOKIE,
  sessionCookieClearOptions,
  sessionCookieOptions
} from '../services/authService.js';
import {
  forgotPasswordSchema,
  loginSchema,
  profileSchema,
  registerSchema,
  resetPasswordSchema,
  changePasswordSchema
} from '../validators/authValidator.js';

const validationFailure = (res, error) => res.status(400).json({
  success: false,
  message: 'Validation failed',
  errors: error.errors.map(item => ({ field: item.path.join('.'), message: item.message }))
});

const setSession = (res, user) => {
  res.cookie(SESSION_COOKIE, createSessionToken(user), sessionCookieOptions());
};

const register = async (req, res, next) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return validationFailure(res, parsed.error);
  try {
    requireJwtSecret();
    const existing = await User.findOne({ email: parsed.data.email }).select('_id');
    if (existing) return res.status(409).json({ success: false, message: 'An account with this email already exists' });

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await User.create({ ...parsed.data, passwordHash });
    setSession(res, user);
    res.status(201).json({ success: true, data: { user: publicUser(user) } });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'An account with this email already exists' });
    next(error);
  }
};

const login = async (req, res, next) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return validationFailure(res, parsed.error);
  try {
    requireJwtSecret();
    const user = await User.findOne({ email: parsed.data.email }).select('+passwordHash');
    const passwordMatches = user ? await bcrypt.compare(parsed.data.password, user.passwordHash) : false;
    if (!user || !passwordMatches) {
      return res.status(401).json({ success: false, message: 'Email or password is incorrect' });
    }
    setSession(res, user);
    res.json({ success: true, data: { user: publicUser(user) } });
  } catch (error) {
    next(error);
  }
};

const currentUser = (req, res) => {
  res.json({
    success: true,
    data: { user: req.user ? publicUser(req.user) : null, sessionExpired: Boolean(req.sessionExpired) }
  });
};

const logout = async (req, res, next) => {
  const token = req.cookies?.[SESSION_COOKIE];
  res.clearCookie(SESSION_COOKIE, sessionCookieClearOptions());
  if (!token) return res.json({ success: true });

  try {
    const payload = jwt.verify(token, requireJwtSecret(), { issuer: 'spendwise' });
    if (typeof payload.sub === 'string') {
      await User.updateOne({ _id: payload.sub }, { $inc: { tokenVersion: 1 } });
    }
    res.json({ success: true });
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError' || error.statusCode === 503) {
      return res.json({ success: true });
    }
    next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) return validationFailure(res, parsed.error);
  try {
    const mailer = await getResetMailer();
    if (!mailer) {
      return res.status(503).json({
        success: false,
        message: 'Password reset email is not configured. Configure SMTP to enable password reset.'
      });
    }

    const user = await User.findOne({ email: parsed.data.email }).select('_id email');
    if (user) {
      const { token, tokenHash } = createResetToken();
      await User.updateOne(
        { _id: user._id },
        { $set: { resetTokenHash: tokenHash, resetTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000) } }
      );
      try {
        await sendPasswordResetEmail(mailer, user.email, token);
      } catch (error) {
        await User.updateOne(
          { _id: user._id, resetTokenHash: tokenHash },
          { $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 } }
        );
        console.error(`Password reset email delivery failed (${error.name}).`);
      }
    }

    res.status(202).json({
      success: true,
      message: 'If an account exists and email delivery succeeds, password reset instructions will arrive shortly.'
    });
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) return validationFailure(res, parsed.error);
  try {
    const tokenHash = hashResetToken(parsed.data.token);
    const user = await User.findOneAndUpdate({
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: { $gt: new Date() }
    }, {
      $set: { passwordHash: await bcrypt.hash(parsed.data.password, 12) },
      $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 },
      $inc: { tokenVersion: 1 }
    }, { new: true, runValidators: true });
    if (!user) {
      return res.status(400).json({ success: false, message: 'This reset link is invalid or has expired. Request a new one.' });
    }

    res.clearCookie(SESSION_COOKIE, sessionCookieClearOptions());
    res.json({ success: true, message: 'Password reset successfully. Please sign in with your new password.' });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) return validationFailure(res, parsed.error);
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { name: parsed.data.name } },
      { new: true, runValidators: true }
    ).select('_id name email');
    if (!user) return res.status(404).json({ success: false, message: 'Account not found' });
    res.json({ success: true, data: { user: publicUser(user) } });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) return validationFailure(res, parsed.error);
  try {
    const user = await User.findById(req.user._id).select('+passwordHash +tokenVersion');
    if (!user) return res.status(404).json({ success: false, message: 'Account not found' });
    if (!(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    const updatedUser = await User.findOneAndUpdate(
      { _id: user._id, tokenVersion: user.tokenVersion },
      {
        $set: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 12) },
        $inc: { tokenVersion: 1 }
      },
      { new: true, runValidators: true }
    );
    if (!updatedUser) {
      return res.status(409).json({ success: false, message: 'Your account changed. Sign in again and retry.' });
    }

    setSession(res, updatedUser);
    res.json({ success: true, data: { user: publicUser(updatedUser) } });
  } catch (error) {
    next(error);
  }
};

export { register, login, currentUser, logout, forgotPassword, resetPassword, updateProfile, changePassword };
