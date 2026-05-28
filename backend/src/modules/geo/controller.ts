import type { Request, Response, NextFunction } from 'express';
import * as service from './service';

export async function yerlesimlerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const il = (req.query.il as string) ?? '';
    const ilce = (req.query.ilce as string) ?? '';
    const items = service.getYerlesimler(il, ilce);
    res.json({ items });
  } catch (err) { next(err); }
}
