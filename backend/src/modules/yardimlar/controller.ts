import type { Request, Response, NextFunction } from 'express';
import * as service from './service';
import { listYardimlarSchema } from './schema';

export async function listHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = listYardimlarSchema.parse(req.query);
    const result = await service.listYardimlar(req.user!, input);
    res.json(result);
  } catch (err) { next(err); }
}
