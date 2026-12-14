import { Router } from 'express';
import * as categoriesRepo from '../repositories/categories.js';
import { wrap } from '../lib/errors.js';

const router = Router();

router.get('/', wrap(async (_req, res) => {
  const { rows } = await categoriesRepo.listActive();
  res.json({ data: rows.map((row) => ({ categoryId: row.id, name: row.name, isActive: true })) });
}));

export default router;
