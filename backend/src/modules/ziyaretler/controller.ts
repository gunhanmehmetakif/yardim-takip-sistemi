import type { Request, Response, NextFunction } from 'express';
import * as service from './service';
import {
  listAktifSchema,
  listGecmisSchema,
  secilebilirOnBasvuruSchema,
  secilebilirIhtiyaclarSchema,
  ekleOnBasvuruSchema,
  ekleIhtiyacSchema,
  kabulEtSchema,
  reddetSchema,
} from './schema';

export async function listAktifHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = listAktifSchema.parse(req.query);
    const result = await service.listAktif(req.user!, input);
    res.json(result);
  } catch (err) { next(err); }
}

export async function listGecmisHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = listGecmisSchema.parse(req.query);
    const result = await service.listGecmis(req.user!, input);
    res.json(result);
  } catch (err) { next(err); }
}

export async function secilebilirOnBasvuruHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = secilebilirOnBasvuruSchema.parse(req.query);
    const result = await service.secilebilirOnBasvurular(req.user!, input);
    res.json(result);
  } catch (err) { next(err); }
}

export async function secilebilirIhtiyaclarHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = secilebilirIhtiyaclarSchema.parse(req.query);
    const result = await service.secilebilirIhtiyaclar(req.user!, input);
    res.json(result);
  } catch (err) { next(err); }
}

export async function ekleOnBasvuruHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = ekleOnBasvuruSchema.parse(req.body);
    const result = await service.ekleOnBasvuru(req.user!, input);
    res.status(201).json(result);
  } catch (err) { next(err); }
}

export async function ekleIhtiyacHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = ekleIhtiyacSchema.parse(req.body);
    const result = await service.ekleIhtiyac(req.user!, input);
    res.status(201).json({ ziyaret: result });
  } catch (err) { next(err); }
}

export async function iptalHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.iptal(req.user!, req.params.id);
    res.json({ ziyaret: result });
  } catch (err) { next(err); }
}

export async function kalemVerildiHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id, kalemId } = req.params;
    const result = await service.kalemVerildi(req.user!, id, kalemId);
    res.json({ ziyaret: result });
  } catch (err) { next(err); }
}

export async function tumunuVerildiHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.tumunuVerildi(req.user!, req.params.id);
    res.json({ ziyaret: result });
  } catch (err) { next(err); }
}

export async function reddetHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = reddetSchema.parse(req.body);
    const result = await service.reddet(req.user!, req.params.id, input);
    res.json({ ziyaret: result });
  } catch (err) { next(err); }
}

export async function kabulHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = kabulEtSchema.parse(req.body);
    const result = await service.kabul(req.user!, req.params.id, input);
    res.status(201).json(result);
  } catch (err) { next(err); }
}
