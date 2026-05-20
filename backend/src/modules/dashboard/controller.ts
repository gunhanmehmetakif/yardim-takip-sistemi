import type { Request, Response } from 'express';
import { getDashboardStats } from './service';
import type { AuthPayload } from '../../middlewares/auth';

export async function statsHandler(req: Request, res: Response) {
  const caller = req.user as AuthPayload;
  const stats = await getDashboardStats(caller);
  res.json(stats);
}
