import { Router } from 'express';
import { listCategoriesHandler } from '../controllers/categories.controller';

const router = Router();
router.get('/', listCategoriesHandler);

export default router;
