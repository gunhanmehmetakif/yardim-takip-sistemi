import type { Request, Response, NextFunction } from 'express';
import * as service from './service';
import { listIhtiyaclarSchema, changeIhtiyacDurumSchema } from './schema';

export async function listHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = listIhtiyaclarSchema.parse(req.query);
    const result = await service.listIhtiyaclar(req.user!, input);
    res.json(result);
  } catch (err) { next(err); }
}

export async function kalemOzetiHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const ozet = await service.getKalemOzeti(req.user!);
    res.json({ ozet });
  } catch (err) { next(err); }
}

export async function changeDurumHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = changeIhtiyacDurumSchema.parse(req.body);
    const ihtiyac = await service.changeIhtiyacDurum(req.user!, req.params.id, input);
    res.json({ ihtiyac });
  } catch (err) { next(err); }
}
