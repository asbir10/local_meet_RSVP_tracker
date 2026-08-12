import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { listCategories } from '../repositories/categories.repo';

export const listCategoriesHandler = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await listCategories();
  res.status(200).json({ success: true, data: categories });
});
