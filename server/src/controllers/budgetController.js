import Budget from '../models/Budget.js';
import { z } from 'zod';
import mongoose from 'mongoose';

const budgetSchema = z.object({
  category: z.string().min(1),
  monthlyLimit: z.number().positive(),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000)
});

const getAll = async (req, res) => {
  try {
    const budgets = await Budget.find({ userId: req.user._id }).sort({ year: -1, month: -1 });
    res.json({ success: true, data: budgets });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch budgets' });
  }
};

const getById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid budget ID' });
    const budget = await Budget.findOne({ _id: req.params.id, userId: req.user._id });
    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }
    res.json({ success: true, data: budget });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch budget' });
  }
};

const create = async (req, res) => {
  try {
    const parsed = budgetSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: parsed.error.errors });
    }
    const budget = new Budget({ ...parsed.data, userId: req.user._id });
    const saved = await budget.save();
    res.status(201).json({ success: true, data: saved });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Duplicate budget entry' });
    }
    res.status(500).json({ success: false, message: 'Failed to create budget' });
  }
};

const update = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid budget ID' });
    const parsed = budgetSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: parsed.error.errors });
    }
    const budget = await Budget.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      parsed.data,
      { new: true, runValidators: true }
    );
    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }
    res.json({ success: true, data: budget });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Duplicate budget entry' });
    }
    res.status(500).json({ success: false, message: 'Failed to update budget' });
  }
};

const deleteBudget = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid budget ID' });
    const budget = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }
    res.json({ success: true, message: 'Budget deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete budget' });
  }
};

export { getAll, getById, create, update, deleteBudget };
