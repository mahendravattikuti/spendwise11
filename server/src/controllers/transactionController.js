import Transaction from '../models/Transaction.js';
import { z } from 'zod';
import mongoose from 'mongoose';
import crypto from 'crypto';
import { categorizeTransaction } from '../services/categorizationService.js';

const transactionSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  amount: z.number().positive('Amount must be greater than zero'),
  type: z.enum(['income', 'expense']),
  category: z.string().trim().min(1, 'Category is required'),
  description: z.string().optional(),
  date: z.union([z.string(), z.date()]).transform(value => new Date(value)).refine(value => !Number.isNaN(value.getTime()), 'Date must be valid'),
  paymentMethod: z.string().optional()
});

const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getAll = async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const filter = { userId: req.user._id };
    if (req.query.type) filter.type = req.query.type;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.search) {
      const search = { $regex: escapeRegex(String(req.query.search)), $options: 'i' };
      filter.$or = [{ title: search }, { description: search }, { category: search }];
    }
    if (req.query.from || req.query.to) {
      filter.date = {};
      if (req.query.from) filter.date.$gte = new Date(req.query.from);
      if (req.query.to) {
        const toDate = String(req.query.to);
        const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(toDate);
        const to = dateOnly ? new Date(`${toDate}T00:00:00.000Z`) : new Date(toDate);
        if (dateOnly) to.setUTCDate(to.getUTCDate() + 1);
        filter.date.$lt = to;
      }
    }
    const sortField = req.query.sort === 'amount' ? 'amount' : 'date';
    const sortDirection = req.query.order === 'asc' ? 1 : -1;
    const [transactions, total] = await Promise.all([
      Transaction.find(filter).sort({ [sortField]: sortDirection }).skip((page - 1) * limit).limit(limit),
      Transaction.countDocuments(filter)
    ]);
    res.json({ success: true, data: transactions, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch transactions' });
  }
};

const getById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid transaction ID' });
    }
    const transaction = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }
    res.json({ success: true, data: transaction });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch transaction' });
  }
};

const create = async (req, res) => {
  try {
    const parsed = transactionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: parsed.error.errors });
    }
    const transaction = await Transaction.create({ ...parsed.data, userId: req.user._id });
    res.status(201).json({ success: true, data: transaction });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Duplicate transaction' });
    }
    res.status(500).json({ success: false, message: 'Failed to create transaction' });
  }
};

const update = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid transaction ID' });
    }
    const parsed = transactionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: parsed.error.errors });
    }
    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      parsed.data,
      { new: true, runValidators: true }
    );
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }
    res.json({ success: true, data: transaction });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Duplicate transaction' });
    }
    res.status(500).json({ success: false, message: 'Failed to update transaction' });
  }
};

const remove = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid transaction ID' });
    }
    const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }
    res.json({ success: true, message: 'Transaction deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete transaction' });
  }
};

const importTransactions = async (req, res, next) => {
  try {
    if (!Array.isArray(req.body?.transactions)) {
      return res.status(400).json({ success: false, message: 'Transactions array is required' });
    }
    if (req.body.transactions.length > 500) {
      return res.status(400).json({ success: false, message: 'A maximum of 500 transactions can be imported at once' });
    }

    const imported = [];
    const failed = [];
    for (let index = 0; index < req.body.transactions.length; index += 1) {
      const row = req.body.transactions[index];
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        failed.push({ row: index + 2, reasons: ['Row must be an object'] });
        continue;
      }
      const title = String(row.title || '').trim();
      const description = String(row.description || '').trim();
      const category = String(row.category || '').trim() || categorizeTransaction(title, description);
      const candidate = {
        title,
        amount: Number(row.amount),
        type: String(row.type || '').trim().toLowerCase(),
        category,
        description,
        date: row.date,
        paymentMethod: String(row.paymentMethod || 'CSV')
      };
      const parsed = transactionSchema.safeParse(candidate);
      if (!parsed.success) {
        failed.push({ row: index + 2, reasons: parsed.error.errors.map(error => error.message) });
        continue;
      }

      const fingerprint = crypto
        .createHash('sha256')
        .update(JSON.stringify({
          title: parsed.data.title.toLowerCase(),
          amount: parsed.data.amount,
          type: parsed.data.type,
          date: parsed.data.date.toISOString().slice(0, 10)
        }))
        .digest('hex');

      try {
        const dateKey = parsed.data.date.toISOString().slice(0, 10);
        const start = new Date(`${dateKey}T00:00:00.000Z`);
        const end = new Date(start);
        end.setUTCDate(end.getUTCDate() + 1);
        const possibleDuplicates = await Transaction.find({
          userId: req.user._id,
          type: parsed.data.type,
          amount: parsed.data.amount,
          date: { $gte: start, $lt: end }
        }).select('title importFingerprint').lean();
        const normalizedTitle = parsed.data.title.toLowerCase();
        const duplicate = possibleDuplicates.some(transaction =>
          transaction.importFingerprint === fingerprint ||
          String(transaction.title || '').trim().toLowerCase() === normalizedTitle
        );
        if (duplicate) {
          failed.push({ row: index + 2, reasons: ['Duplicate transaction'] });
          continue;
        }
        const transaction = await Transaction.create({
          ...parsed.data,
          userId: req.user._id,
          importFingerprint: fingerprint
        });
        imported.push(transaction);
      } catch (error) {
        if (error.code === 11000) {
          failed.push({ row: index + 2, reasons: ['Duplicate transaction'] });
        } else {
          throw error;
        }
      }
    }
    res.status(201).json({
      success: true,
      data: { imported: imported.length, failed, duplicateCount: failed.filter(item => item.reasons.includes('Duplicate transaction')).length }
    });
  } catch (error) {
    next(error);
  }
};

export { getAll, getById, create, update, remove, importTransactions };
