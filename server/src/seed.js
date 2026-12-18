import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import connectDB from './config/db.js';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Transaction from './models/Transaction.js';
import Budget from './models/Budget.js';
import { categorizeTransaction } from './services/categorizationService.js';
import { passwordSchema } from './validators/authValidator.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const rows = [
  ['Monthly Salary', 45000, 'income', 'Salary', '2026-12-01', 'Salary'],
  ['Salary', 45000, 'income', 'Salary', '2026-11-01', 'Salary'],
  ['Salary', 45000, 'income', 'Salary', '2026-10-01', 'Salary'],
  ['Grocery Shopping', 2500, 'expense', 'Food', '2026-12-03', 'Shopping'],
  ['Swiggy Food Delivery', 650, 'expense', 'Food', '2026-12-05', 'UPI'],
  ['Uber Ride', 450, 'expense', 'Transport', '2026-12-07', 'UPI'],
  ['Airtel Internet Bill', 999, 'expense', 'Bills', '2026-12-08', 'Card'],
  ['Amazon Shopping', 2200, 'expense', 'Shopping', '2026-12-10', 'Card'],
  ['Electricity Bill', 1500, 'expense', 'Bills', '2026-12-12', 'UPI'],
  ['Grocery Shopping', 3200, 'expense', 'Food', '2026-11-04', 'Card'],
  ['Zomato', 1100, 'expense', 'Food', '2026-11-09', 'UPI'],
  ['Netflix', 649, 'expense', 'Entertainment', '2026-11-11', 'Card'],
  ['Grocery Shopping', 2800, 'expense', 'Food', '2026-10-03', 'Card'],
  ['Food Delivery', 900, 'expense', 'Food', '2026-10-08', 'UPI'],
  ['Movie Tickets', 800, 'expense', 'Entertainment', '2026-10-15', 'UPI']
];

await connectDB();
const demoEmail = process.env.DEMO_USER_EMAIL?.trim().toLowerCase();
const demoPassword = process.env.DEMO_USER_PASSWORD;
if (!demoEmail || !demoPassword) {
  throw new Error('Set DEMO_USER_EMAIL and DEMO_USER_PASSWORD in server/.env before seeding.');
}
passwordSchema.parse(demoPassword);
let demoUser = await User.findOne({ email: demoEmail });
if (!demoUser) {
  demoUser = await User.create({
    name: 'Demo User',
    email: demoEmail,
    passwordHash: await bcrypt.hash(demoPassword, 12)
  });
}
await Promise.all([
  Transaction.deleteMany({ userId: demoUser._id }),
  Budget.deleteMany({ userId: demoUser._id })
]);
const transactions = rows.map(([title, amount, type, category, date, paymentMethod]) => ({
  userId: demoUser._id,
  title,
  amount,
  type,
  category: type === 'expense' ? category || categorizeTransaction(title) : category,
  date: new Date(`${date}T12:00:00.000Z`),
  paymentMethod,
  description: title
}));
await Transaction.insertMany(transactions);
await Budget.insertMany([
  { userId: demoUser._id, category: 'Food', monthlyLimit: 5000, month: 12, year: 2026 },
  { userId: demoUser._id, category: 'Transport', monthlyLimit: 3000, month: 12, year: 2026 },
  { userId: demoUser._id, category: 'Shopping', monthlyLimit: 4000, month: 12, year: 2026 },
  { userId: demoUser._id, category: 'Bills', monthlyLimit: 4000, month: 12, year: 2026 }
]);
console.log(`Seeded ${transactions.length} transactions and 4 budgets`);
await mongoose.disconnect();
