import { Router } from 'express';

import { requirePermission } from '../../middleware/require-permission.ts';
import { getInventorySummary } from './inventory.controller.ts';

export const inventoryRouter = Router();

inventoryRouter.get(
  '/summary',
  requirePermission('stock:read'),
  getInventorySummary,
);
