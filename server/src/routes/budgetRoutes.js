import { Router } from 'express';
import {
  getAll,
  getById,
  create,
  update,
  deleteBudget
} from '../controllers/budgetController.js';

const router = Router();

router.get('/', getAll);
router.get('/:id', getById);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', deleteBudget);

export default router;