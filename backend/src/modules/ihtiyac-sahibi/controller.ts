import type { Request, Response, NextFunction } from 'express';
import * as service from './service';
import {
  createIhtiyacSahibiSchema,
  updateIhtiyacSahibiSchema,
  changeDurumSchema,
  listIhtiyacSahipleriSchema,
  createHaneBireyiSchema,
  updateHaneBireyiSchema,
  createIhtiyacSchema,
  changeIhtiyacDurumSchema,
  createYardimSchema,
  createNotSchema,
} from './schema';

export async function listHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = listIhtiyacSahipleriSchema.parse(req.query);
    const result = await service.listIhtiyacSahipleri(req.user!, input);
    res.json(result);
  } catch (err) { next(err); }
}

export async function createHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createIhtiyacSahibiSchema.parse(req.body);
    const record = await service.createIhtiyacSahibi(req.user!, input);
    res.status(201).json({ ihtiyacSahibi: record });
  } catch (err) { next(err); }
}

export async function getHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const record = await service.getIhtiyacSahibi(req.user!, req.params.id);
    res.json({ ihtiyacSahibi: record });
  } catch (err) { next(err); }
}

export async function updateHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = updateIhtiyacSahibiSchema.parse(req.body);
    const record = await service.updateIhtiyacSahibi(req.user!, req.params.id, input);
    res.json({ ihtiyacSahibi: record });
  } catch (err) { next(err); }
}

export async function changeDurumHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = changeDurumSchema.parse(req.body);
    const record = await service.changeDurum(req.user!, req.params.id, input);
    res.json({ ihtiyacSahibi: record });
  } catch (err) { next(err); }
}

// Hane bireyleri
export async function addHaneBireyiHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createHaneBireyiSchema.parse(req.body);
    const birey = await service.addHaneBireyi(req.user!, req.params.id, input);
    res.status(201).json({ haneBireyi: birey });
  } catch (err) { next(err); }
}

export async function updateHaneBireyiHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = updateHaneBireyiSchema.parse(req.body);
    const birey = await service.updateHaneBireyi(req.user!, req.params.id, req.params.bid, input);
    res.json({ haneBireyi: birey });
  } catch (err) { next(err); }
}

export async function deleteHaneBireyiHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await service.deleteHaneBireyi(req.user!, req.params.id, req.params.bid);
    res.status(204).send();
  } catch (err) { next(err); }
}

// İhtiyaçlar
export async function listIhtiyaclarHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const ihtiyaclar = await service.listIhtiyaclar(req.user!, req.params.id);
    res.json({ ihtiyaclar });
  } catch (err) { next(err); }
}

export async function addIhtiyacHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createIhtiyacSchema.parse(req.body);
    const ihtiyac = await service.addIhtiyac(req.user!, req.params.id, input);
    res.status(201).json({ ihtiyac });
  } catch (err) { next(err); }
}

export async function changeIhtiyacDurumHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = changeIhtiyacDurumSchema.parse(req.body);
    const ihtiyac = await service.changeIhtiyacDurum(req.user!, req.params.id, req.params.iid, input);
    res.json({ ihtiyac });
  } catch (err) { next(err); }
}

export async function deleteIhtiyacHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await service.deleteIhtiyac(req.user!, req.params.id, req.params.iid);
    res.status(204).send();
  } catch (err) { next(err); }
}

// Yardımlar
export async function listYardimlarHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const yardimlar = await service.listYardimlar(req.user!, req.params.id);
    res.json({ yardimlar });
  } catch (err) { next(err); }
}

export async function addYardimHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createYardimSchema.parse(req.body);
    const yardim = await service.addYardim(req.user!, req.params.id, input);
    res.status(201).json({ yardim });
  } catch (err) { next(err); }
}

export async function deleteYardimHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await service.deleteYardim(req.user!, req.params.id, req.params.yid);
    res.status(204).send();
  } catch (err) { next(err); }
}

// Notlar
export async function listNotlarHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const notlar = await service.listNotlar(req.user!, req.params.id);
    res.json({ notlar });
  } catch (err) { next(err); }
}

export async function addNotHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createNotSchema.parse(req.body);
    const not = await service.addNot(req.user!, req.params.id, input);
    res.status(201).json({ not });
  } catch (err) { next(err); }
}

export async function deleteNotHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await service.deleteNot(req.user!, req.params.id, req.params.nid);
    res.status(204).send();
  } catch (err) { next(err); }
}
