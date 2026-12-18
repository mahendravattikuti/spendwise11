import { afterEach, describe, expect, it, vi } from 'vitest';
import { Types } from 'mongoose';
import Transaction from '../models/Transaction.js';
import { importTransactions } from '../controllers/transactionController.js';

afterEach(() => vi.restoreAllMocks());

describe('transaction CSV import', () => {
  it('reports malformed rows without aborting the import request', async () => {
    const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();

    await importTransactions({
      user: { _id: new Types.ObjectId() },
      body: { transactions: [null] }
    }, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(response.status).toHaveBeenCalledWith(201);
    expect(response.json.mock.calls[0][0].data.failed).toEqual([
      { row: 2, reasons: ['Row must be an object'] }
    ]);
  });

  it('detects a duplicate of a manually created transaction', async () => {
    const userId = new Types.ObjectId();
    const query = {
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([{ title: 'Coffee shop', importFingerprint: null }])
    };
    vi.spyOn(Transaction, 'find').mockReturnValue(query);
    const create = vi.spyOn(Transaction, 'create');
    const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();

    await importTransactions({
      user: { _id: userId },
      body: { transactions: [{
        title: 'Coffee shop',
        amount: 4.5,
        type: 'expense',
        date: '2026-12-18',
        category: 'Food'
      }] }
    }, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
    expect(response.status).toHaveBeenCalledWith(201);
    expect(response.json.mock.calls[0][0].data).toMatchObject({
      imported: 0,
      duplicateCount: 1,
      failed: [{ row: 2, reasons: ['Duplicate transaction'] }]
    });
  });
});
