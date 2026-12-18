import { getOverview, getMonthly, getCategories, getBudgetProgress } from '../services/analyticsService.js';
import { generateInsights } from '../services/spendingInsightService.js';

const overview = async (req, res) => res.json({ success: true, data: await getOverview(req.user._id, req.query.year, req.query.month) });
const monthly = async (req, res) => res.json({ success: true, data: await getMonthly(req.user._id, req.query.year) });
const categories = async (req, res) => res.json({ success: true, data: await getCategories(req.query.year, req.query.month, req.user._id) });
const insights = async (req, res) => res.json({
  success: true,
  data: await generateInsights(req.user._id, {
    threshold: Number(req.query.threshold) || 30,
    year: req.query.year,
    month: req.query.month
  })
});
const budgets = async (req, res) => {
  const now = new Date();
  const year = Number(req.query.year) || now.getFullYear();
  const month = Number(req.query.month) || now.getMonth() + 1;
  res.json({ success: true, data: await getBudgetProgress(year, month, req.user._id) });
};

export { overview, monthly, categories, insights, budgets };
