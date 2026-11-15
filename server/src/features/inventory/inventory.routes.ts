import { Router } from 'express';

import { getInventorySummary } from './inventory.controller.ts';

export const inventoryRouter = Router();

inventoryRouter.get(
  '/summary',
  getInventorySummary,
);
