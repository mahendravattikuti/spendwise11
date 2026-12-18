import { Schema, model } from 'mongoose';

const transactionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  type: { type: String, enum: ['income', 'expense'], required: true },
  category: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  date: { type: Date, required: true },
  paymentMethod: { type: String, default: '' },
  importFingerprint: { type: String, default: null }
}, { timestamps: true });

transactionSchema.index(
  { userId: 1, importFingerprint: 1 },
  { unique: true, partialFilterExpression: { importFingerprint: { $type: 'string' } } }
);
transactionSchema.index({ date: -1 });
transactionSchema.index({ type: 1, category: 1 });

export default model('Transaction', transactionSchema);