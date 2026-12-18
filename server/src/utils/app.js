import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import authRoutes from '../routes/authRoutes.js';
import { requireAuth } from '../middleware/requireAuth.js';
import transactionRoutes from '../routes/transactionRoutes.js';
import budgetRoutes from '../routes/budgetRoutes.js';
import analyticsRoutes from '../routes/analyticsRoutes.js';
import { notFound, errorHandler } from '../middleware/errorMiddleware.js';

export const createApp = () => {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

  app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));
  app.use('/api/auth', authRoutes);
  app.use('/api/transactions', requireAuth, transactionRoutes);
  app.use('/api/budgets', requireAuth, budgetRoutes);
  app.use('/api/analytics', requireAuth, analyticsRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
};
