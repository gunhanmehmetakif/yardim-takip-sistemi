import type { Request, Response, NextFunction } from 'express';
import * as service from './service';
import {
  createOnBasvuruSchema,
  listOnBasvuruSchema,
  reddetSchema,
  kabulEtSchema,
} from './schema';

export async function listHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = listOnBasvuruSchema.parse(req.query);
    const result = await service.listOnBasvurular(req.user!, input);
    res.json(result);
  } catch (err) { next(err); }
}

export async function createHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createOnBasvuruSchema.parse(req.body);
    const record = await service.createOnBasvuru(req.user!, input);
    res.status(201).json({ onBasvuru: record });
  } catch (err) { next(err); }
}

export async function getHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const record = await service.getOnBasvuru(req.user!, req.params.id);
    res.json({ onBasvuru: record });
  } catch (err) { next(err); }
}

export async function reddetHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = reddetSchema.parse(req.body);
    const record = await service.reddetOnBasvuru(req.user!, req.params.id, input);
    res.json({ onBasvuru: record });
  } catch (err) { next(err); }
}

export async function kabulEtHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = kabulEtSchema.parse(req.body);
    const result = await service.kabulEtOnBasvuru(req.user!, req.params.id, input);
    res.status(201).json(result);
  } catch (err) { next(err); }
}

export async function deleteHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await service.deleteOnBasvuru(req.user!, req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
}
