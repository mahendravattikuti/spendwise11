import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import connectDB from '../config/db.js';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const removeLegacyUniqueIndex = async (collection, name) => {
  const indexes = await collection.indexes();
  if (indexes.some(index => index.name === name && index.unique)) {
    await collection.dropIndex(name);
    console.log(`Removed legacy unique index: ${name}`);
  }
};

await connectDB();

const transactions = mongoose.connection.collection('transactions');
const budgets = mongoose.connection.collection('budgets');

await removeLegacyUniqueIndex(transactions, 'title_1_date_1_type_1');
await removeLegacyUniqueIndex(transactions, 'importFingerprint_1');
await removeLegacyUniqueIndex(budgets, 'category_1_month_1_year_1');

await transactions.createIndex(
  { userId: 1, importFingerprint: 1 },
  {
    name: 'userId_1_importFingerprint_1',
    unique: true,
    partialFilterExpression: { importFingerprint: { $type: 'string' } }
  }
);
await budgets.createIndex(
  { userId: 1, category: 1, month: 1, year: 1 },
  { name: 'userId_1_category_1_month_1_year_1', unique: true }
);

console.log('Authentication indexes are ready. Existing unowned documents were not modified.');
await mongoose.disconnect();
