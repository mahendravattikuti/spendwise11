import { Router } from 'express';
import {
  getAll,
  getById,
  create,
  update,
  remove,
  importTransactions
} from '../controllers/transactionController.js';

const router = Router();

router.get('/', getAll);
router.get('/:id', getById);
router.post('/', create);
router.post('/import', importTransactions);
router.put('/:id', update);
router.delete('/:id', remove);

export default router;
