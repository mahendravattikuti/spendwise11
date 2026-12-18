import { afterEach, describe, expect, it, vi } from 'vitest';
import { Types } from 'mongoose';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import { getBudgetProgress } from '../services/analyticsService.js';

afterEach(() => vi.restoreAllMocks());

describe('budget progress', () => {
  it('warns at 80% and marks 100% and above as at or over budget', async () => {
    const userId = new Types.ObjectId();
    const budgets = [
      { _id: new Types.ObjectId(), category: 'Food', monthlyLimit: 100, month: 12, year: 2026 },
      { _id: new Types.ObjectId(), category: 'Bills', monthlyLimit: 100, month: 12, year: 2026 },
      { _id: new Types.ObjectId(), category: 'Travel', monthlyLimit: 100, month: 12, year: 2026 }
    ];
    vi.spyOn(Budget, 'find').mockReturnValue({ lean: vi.fn().mockResolvedValue(budgets) });
    vi.spyOn(Transaction, 'aggregate').mockResolvedValue([
      { _id: 'Food', amount: 80 },
      { _id: 'Bills', amount: 100 },
      { _id: 'Travel', amount: 125 }
    ]);

    const progress = await getBudgetProgress(2026, 12, userId);

    expect(progress.map(item => item.status)).toEqual(['warning', 'over', 'over']);
  });
});
