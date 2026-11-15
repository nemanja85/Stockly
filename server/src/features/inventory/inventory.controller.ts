import type { Request, Response } from 'express';
import {
    getInventorySummary as getInventorySummaryRecord
} from './inventory.service.ts';

export async function getInventorySummary(
  _request: Request,
  response: Response,
): Promise<void> {
  const summary = await getInventorySummaryRecord();

  response.status(200).json({
    data: summary,
  });
}
