import Transaction from '../models/Transaction.js';
import { getBudgetProgress } from './analyticsService.js';

export const generateInsights = async (userId, { threshold = 30, year, month } = {}) => {
  const now = new Date();
  const currentYear = Number(year) || now.getFullYear();
  const currentMonth = Number(month) || now.getMonth() + 1;
  const currentStart = new Date(currentYear, currentMonth - 1, 1);
  const nextMonth = new Date(currentYear, currentMonth, 1);
  const transactions = await Transaction.find({
    userId,
    type: 'expense',
    date: { $gte: new Date(currentYear - 2, currentMonth - 1, 1), $lt: nextMonth }
  }).lean();

  const historyByCategory = new Map();
  const currentByCategory = new Map();
  for (const transaction of transactions) {
    const date = new Date(transaction.date);
    const category = transaction.category || 'Other';
    const isCurrent = date >= currentStart && date < nextMonth;
    const target = isCurrent ? currentByCategory : historyByCategory;
    const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
    if (!target.has(category)) target.set(category, new Map());
    const monthly = target.get(category);
    monthly.set(monthKey, (monthly.get(monthKey) || 0) + transaction.amount);
  }

  const unusual = [];
  for (const [category, currentMonths] of currentByCategory) {
    const current = [...currentMonths.values()].reduce((sum, value) => sum + value, 0);
    const historical = historyByCategory.get(category);
    if (!historical) continue;
    const historicalMonths = [...historical.values()].filter(value => value > 0);
    if (historicalMonths.length < 2) continue;
    const average = historicalMonths.reduce((sum, value) => sum + value, 0) / historicalMonths.length;
    if (average <= 0) continue;
    const increase = ((current - average) / average) * 100;
    if (increase >= threshold) {
      unusual.push({
        type: 'unusual_spending',
        category,
        current,
        historicalAverage: Math.round(average * 100) / 100,
        increase: Math.round(increase * 10) / 10,
        message: `${category} spending is ${Math.round(increase)}% above your historical monthly average.`,
        calculation: 'Compared current calendar month with at least 2 previous months of recorded expenses.'
      });
    }
  }

  const budgetProgress = await getBudgetProgress(currentYear, currentMonth, userId);
  const alerts = budgetProgress
    .filter(budget => budget.status !== 'healthy')
    .map(budget => ({
      type: 'budget_alert',
      category: budget.category,
      percentage: budget.percentage,
      message: budget.status === 'over'
        ? budget.remaining < 0
          ? `${budget.category} is over budget by ₹${Math.abs(Math.round(budget.remaining))}.`
          : `${budget.category} has reached its monthly budget limit.`
        : `${budget.category} spending has reached ${budget.percentage}% of its monthly budget.`
    }));

  const recommendations = unusual.map(item => ({
    type: 'recommendation',
    category: item.category,
    message: `Review recent ${item.category.toLowerCase()} purchases and set a limit if this increase is not planned.`
  }));

  return { unusual, alerts, recommendations };
};
