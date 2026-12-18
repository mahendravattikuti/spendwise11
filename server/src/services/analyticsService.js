import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';
import { Types } from 'mongoose';

const startOfMonth = (year, month) => new Date(year, month - 1, 1);
const endOfMonth = (year, month) => new Date(year, month, 1);

export const getOverview = async (userId, year, month) => {
  const ownerId = new Types.ObjectId(userId);
  const now = new Date();
  const selectedMonth = Number(month) || now.getMonth() + 1;
  const selectedYear = Number(year) || now.getFullYear();
  const totals = await Transaction.aggregate([
    { $match: { userId: ownerId } },
    { $group: { _id: '$type', total: { $sum: '$amount' } } }
  ]);
  const monthExpenses = await Transaction.aggregate([
    { $match: { userId: ownerId, type: 'expense', date: { $gte: startOfMonth(selectedYear, selectedMonth), $lt: endOfMonth(selectedYear, selectedMonth) } } },
    { $group: { _id: null, total: { $sum: '$amount' } } }
  ]);
  const budgets = await Budget.find({ userId: ownerId, month: selectedMonth, year: selectedYear }).lean();
  const categoryTotals = await Transaction.aggregate([
    { $match: { userId: ownerId, type: 'expense', date: { $gte: startOfMonth(selectedYear, selectedMonth), $lt: endOfMonth(selectedYear, selectedMonth) } } },
    { $group: { _id: '$category', total: { $sum: '$amount' } } }
  ]);
  const income = totals.find(item => item._id === 'income')?.total || 0;
  const expenses = totals.find(item => item._id === 'expense')?.total || 0;
  const mtdSpending = monthExpenses[0]?.total || 0;
  const budgetLimit = budgets.reduce((sum, budget) => sum + budget.monthlyLimit, 0);
  const spendingByCategory = Object.fromEntries(categoryTotals.map(item => [item._id, item.total]));
  const remainingBudget = Math.max(budgetLimit - mtdSpending, 0);

  return {
    totalIncome: income,
    totalExpenses: expenses,
    netSavings: income - expenses,
    savingsRate: income > 0 ? ((income - expenses) / income) * 100 : 0,
    mtdSpending,
    remainingBudget,
    budgetLimit,
    month: selectedMonth,
    year: selectedYear
  };
};

export const getMonthly = async (userId, year) => {
  const ownerId = new Types.ObjectId(userId);
  const match = { userId: ownerId, date: { $type: 'date' } };
  if (Number(year)) {
    match.date = { $gte: new Date(Number(year), 0, 1), $lt: new Date(Number(year) + 1, 0, 1) };
  }
  const rows = await Transaction.aggregate([
    { $match: match },
    { $group: {
      _id: { year: { $year: '$date' }, month: { $month: '$date' }, type: '$type' },
      total: { $sum: '$amount' }
    } },
    { $sort: { '_id.year': 1, '_id.month': 1 } }
  ]);
  const map = new Map();
  for (const row of rows) {
    const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
    if (!map.has(key)) map.set(key, { month: key, income: 0, expenses: 0 });
    map.get(key)[row._id.type === 'income' ? 'income' : 'expenses'] = row.total;
  }
  return [...map.values()];
};

export const getCategories = async (year, month, userId) => {
  const match = { userId: new Types.ObjectId(userId), type: 'expense' };
  if (year && month) match.date = { $gte: startOfMonth(Number(year), Number(month)), $lt: endOfMonth(Number(year), Number(month)) };
  const rows = await Transaction.aggregate([
    { $match: match },
    { $group: { _id: '$category', amount: { $sum: '$amount' } } },
    { $sort: { amount: -1 } }
  ]);
  return rows.map(row => ({ category: row._id, amount: row.amount }));
};

export const getBudgetProgress = async (year, month, userId) => {
  const ownerId = new Types.ObjectId(userId);
  const budgets = await Budget.find({ userId: ownerId, year: Number(year), month: Number(month) }).lean();
  if (!budgets.length) return [];
  const spent = await Transaction.aggregate([
    { $match: { userId: ownerId, type: 'expense', date: { $gte: startOfMonth(Number(year), Number(month)), $lt: endOfMonth(Number(year), Number(month)) } } },
    { $group: { _id: '$category', amount: { $sum: '$amount' } } }
  ]);
  const spentMap = Object.fromEntries(spent.map(item => [item._id, item.amount]));
  return budgets.map(budget => {
    const actual = spentMap[budget.category] || 0;
    const percentage = budget.monthlyLimit > 0 ? (actual / budget.monthlyLimit) * 100 : 0;
    return {
      ...budget,
      actual,
      remaining: budget.monthlyLimit - actual,
      percentage: Math.round(percentage * 10) / 10,
      status: percentage >= 100 ? 'over' : percentage >= 80 ? 'warning' : 'healthy'
    };
  });
};
