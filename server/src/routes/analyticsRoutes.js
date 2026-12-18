import { Router } from 'express';
import { overview, monthly, categories, insights, budgets } from '../controllers/analyticsController.js';

const router = Router();
router.get('/overview', overview);
router.get('/monthly', monthly);
router.get('/categories', categories);
router.get('/insights', insights);
router.get('/budgets', budgets);

export default router;
