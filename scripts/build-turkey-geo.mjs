// Üretir: frontend/src/data/turkeyGeo.ts
// Kaynak: data/turkey-geo/tr_iller.json + tr_ilceler.json
// Çalıştır: node scripts/build-turkey-geo.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const iller = JSON.parse(readFileSync(resolve(ROOT, 'data/turkey-geo/tr_iller.json'), 'utf8'));
const ilceler = JSON.parse(readFileSync(resolve(ROOT, 'data/turkey-geo/tr_ilceler.json'), 'utf8'));

const collator = new Intl.Collator('tr', { sensitivity: 'base' });

// İlçeleri il ID'sine göre grupla, alfabetik sırala
const ilceByIl = new Map();
for (const ilce of ilceler) {
  if (!ilceByIl.has(ilce.ilId)) ilceByIl.set(ilce.ilId, []);
  ilceByIl.get(ilce.ilId).push(ilce.ad);
}
for (const arr of ilceByIl.values()) arr.sort((a, b) => collator.compare(a, b));

// turkeyGeo.ts formatına çevir (plaka sırasıyla)
const sortedIller = [...iller].sort((a, b) => a.plaka - b.plaka);
const turkeyGeo = sortedIller.map(il => ({
  city: il.ad,
  plate_code: il.plaka,
  counties: ilceByIl.get(il.id) ?? [],
}));

const totalIlce = turkeyGeo.reduce((sum, c) => sum + c.counties.length, 0);

// TS string olarak serialize et — JSON.stringify yeterli ama interface header ekleyeceğiz
const lines = turkeyGeo.map(c =>
  `  { city: ${JSON.stringify(c.city)}, plate_code: ${c.plate_code}, counties: [${c.counties.map(x => JSON.stringify(x)).join(',')}] },`
).join('\n');

const out = `export interface CityData {
  city: string;
  plate_code: number;
  counties: string[];
}

// Otomatik üretildi — elle düzenleme. Yeniden üretmek için:
//   node scripts/build-turkey-geo.mjs
// Kaynak: data/turkey-geo/tr_iller.json + tr_ilceler.json (İçişleri Bakanlığı resmi listesi)
export const TURKEY_GEO: CityData[] = [
${lines}
];

export const CITY_NAMES = TURKEY_GEO.map((c) => c.city).sort((a, b) => a.localeCompare(b, 'tr'));

export function getCounties(cityName: string): string[] {
  return TURKEY_GEO.find((c) => c.city === cityName)?.counties ?? [];
}
`;

const outPath = resolve(ROOT, 'frontend/src/data/turkeyGeo.ts');
writeFileSync(outPath, out, 'utf8');

console.log(`Yazildi: ${outPath}`);
console.log(`  Il sayisi   : ${turkeyGeo.length}`);
console.log(`  Ilce sayisi : ${totalIlce}`);
// Sağlama
const ankaraIlceler = turkeyGeo.find(c => c.city === 'Ankara')?.counties ?? [];
const istanbulIlceler = turkeyGeo.find(c => c.city === 'İstanbul')?.counties ?? [];
const hakkariIlceler = turkeyGeo.find(c => c.city === 'Hakkari')?.counties ?? [];
const artvinIlceler = turkeyGeo.find(c => c.city === 'Artvin')?.counties ?? [];
console.log(`  Ankara/Kahramankazan var? ${ankaraIlceler.includes('Kahramankazan')} (eski "Kazan" var mi? ${ankaraIlceler.includes('Kazan')})`);
console.log(`  Istanbul/Eyupsultan var?  ${istanbulIlceler.includes('Eyüpsultan')} (eski "Eyup" var mi? ${istanbulIlceler.includes('Eyüp')})`);
console.log(`  Hakkari/Derecik var?      ${hakkariIlceler.includes('Derecik')}`);
console.log(`  Artvin/Kemalpasa var?     ${artvinIlceler.includes('Kemalpaşa')}`);
