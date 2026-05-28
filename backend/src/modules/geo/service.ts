import { readFileSync } from 'fs';
import { resolve } from 'path';
import { AppError } from '../../utils/AppError';

interface Il { id: number; ad: string; plaka: number }
interface Ilce { id: number; ilId: number; ad: string }
interface Yerlesim { id: number; ilceId: number; ad: string; tur: 'mahalle' | 'koy'; baglilik?: string }

export interface YerlesimItem {
  ad: string;
  tur: 'mahalle' | 'koy';
  baglilik?: string;
}

const GEO_DIR = resolve(__dirname, '../../../../data/turkey-geo');

let ilceIdByKey: Map<string, number> | null = null;
let yerlesimlerByIlceId: Map<number, YerlesimItem[]> | null = null;

function normalize(s: string): string {
  return s
    .toLocaleLowerCase('tr')
    .replace(/i̇/g, 'i')
    .trim();
}

function loadIfNeeded() {
  if (ilceIdByKey && yerlesimlerByIlceId) return;

  const iller: Il[] = JSON.parse(readFileSync(resolve(GEO_DIR, 'tr_iller.json'), 'utf8'));
  const ilceler: Ilce[] = JSON.parse(readFileSync(resolve(GEO_DIR, 'tr_ilceler.json'), 'utf8'));
  const yerlesimler: Yerlesim[] = JSON.parse(readFileSync(resolve(GEO_DIR, 'tr_yerlesimler.json'), 'utf8'));

  const ilAdById = new Map<number, string>();
  for (const il of iller) ilAdById.set(il.id, il.ad);

  ilceIdByKey = new Map();
  for (const ilce of ilceler) {
    const ilAd = ilAdById.get(ilce.ilId);
    if (!ilAd) continue;
    ilceIdByKey.set(`${normalize(ilAd)}|${normalize(ilce.ad)}`, ilce.id);
  }

  yerlesimlerByIlceId = new Map();
  const collator = new Intl.Collator('tr', { sensitivity: 'base' });
  for (const y of yerlesimler) {
    if (!yerlesimlerByIlceId.has(y.ilceId)) yerlesimlerByIlceId.set(y.ilceId, []);
    yerlesimlerByIlceId.get(y.ilceId)!.push({ ad: y.ad, tur: y.tur, baglilik: y.baglilik });
  }
  for (const arr of yerlesimlerByIlceId.values()) {
    arr.sort((a, b) => {
      if (a.tur !== b.tur) return a.tur === 'mahalle' ? -1 : 1;
      return collator.compare(a.ad, b.ad);
    });
  }
}

export function getYerlesimler(il: string, ilce: string): YerlesimItem[] {
  loadIfNeeded();
  if (!il?.trim() || !ilce?.trim()) {
    throw new AppError(400, 'il ve ilce parametreleri zorunludur');
  }
  const key = `${normalize(il)}|${normalize(ilce)}`;
  const ilceId = ilceIdByKey!.get(key);
  if (!ilceId) return [];
  return yerlesimlerByIlceId!.get(ilceId) ?? [];
}
