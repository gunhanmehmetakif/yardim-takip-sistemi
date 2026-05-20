import type { Request, Response, NextFunction } from 'express';
import * as service from './service';
import { createYardimKalemiSchema, updateYardimKalemiSchema } from './schema';

export async function listHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const kalemleri = await service.listYardimKalemleri(req.user!);
    res.json({ kalemleri });
  } catch (err) { next(err); }
}

export async function createHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createYardimKalemiSchema.parse(req.body);
    const kalem = await service.createYardimKalemi(req.user!, input);
    res.status(201).json({ kalem });
  } catch (err) { next(err); }
}

export async function updateHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = updateYardimKalemiSchema.parse(req.body);
    const kalem = await service.updateYardimKalemi(req.user!, req.params.id, input);
    res.json({ kalem });
  } catch (err) { next(err); }
}

export async function toggleHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const kalem = await service.toggleYardimKalemi(req.user!, req.params.id);
    res.json({ kalem });
  } catch (err) { next(err); }
}
