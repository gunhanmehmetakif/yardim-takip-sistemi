// Birleştirir: tr_mahalleler.json + tr_koyler.json → tr_yerlesimler.json
// Çalıştır: node scripts/build-yerlesimler.mjs

import { readFileSync, writeFileSync, statSync, unlinkSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const GEO = resolve(ROOT, 'data/turkey-geo');

const mahalleler = JSON.parse(readFileSync(resolve(GEO, 'tr_mahalleler.json'), 'utf8'));
const koyler = JSON.parse(readFileSync(resolve(GEO, 'tr_koyler.json'), 'utf8'));

const collator = new Intl.Collator('tr', { sensitivity: 'base' });

// Birleştir — önce mahalleler, sonra köyler
const merged = [];
for (const m of mahalleler) merged.push({ ilceId: m.ilceId, ad: m.ad, tur: 'mahalle', baglilik: m.baglilik ?? null });
for (const k of koyler) merged.push({ ilceId: k.ilceId, ad: k.ad, tur: 'koy' });

// Sırala: ilceId → tur (mahalleler önce) → ad
merged.sort((a, b) => {
  if (a.ilceId !== b.ilceId) return a.ilceId - b.ilceId;
  if (a.tur !== b.tur) return a.tur === 'mahalle' ? -1 : 1;
  return collator.compare(a.ad, b.ad);
});

// Global ID ata
merged.forEach((y, i) => { y.id = i + 1; });

// Çıktı objesi: id field önce gelsin (okunabilirlik)
const yerlesimler = merged.map(y => ({
  id: y.id,
  ilceId: y.ilceId,
  ad: y.ad,
  tur: y.tur,
  baglilik: y.baglilik ?? undefined,
})).map(y => {
  const out = { id: y.id, ilceId: y.ilceId, ad: y.ad, tur: y.tur };
  if (y.baglilik) out.baglilik = y.baglilik;
  return out;
});

const outPath = resolve(GEO, 'tr_yerlesimler.json');
writeFileSync(outPath, JSON.stringify(yerlesimler), 'utf8');

// === Doğrulama ===
const mahalleCount = yerlesimler.filter(y => y.tur === 'mahalle').length;
const koyCount = yerlesimler.filter(y => y.tur === 'koy').length;
const ilceyeSahipYerlesim = new Set(yerlesimler.map(y => y.ilceId)).size;

// Aynı ilçede aynı ad çakışması var mı?
const collisions = [];
const seen = new Map(); // `${ilceId}|${adLower}` -> [turlar]
for (const y of yerlesimler) {
  const key = `${y.ilceId}|${y.ad.toLocaleLowerCase('tr')}`;
  if (!seen.has(key)) seen.set(key, []);
  seen.get(key).push({ id: y.id, tur: y.tur, ad: y.ad });
}
for (const [key, entries] of seen) {
  if (entries.length > 1) {
    const turler = entries.map(e => e.tur);
    if (new Set(turler).size > 1) {
      collisions.push({ key, entries });
    }
  }
}

console.log('=== tr_yerlesimler.json UREITLDI ===');
console.log(`Toplam yerlesim   : ${yerlesimler.length}`);
console.log(`  Mahalle         : ${mahalleCount}`);
console.log(`  Koy             : ${koyCount}`);
console.log(`Yerlesimi olan ilce: ${ilceyeSahipYerlesim}`);
console.log(`Dosya boyutu      : ${(statSync(outPath).size/1024).toFixed(1)} KB`);
console.log('');
console.log(`Ayni ilcede mahalle+koy ad cakismasi: ${collisions.length}`);
if (collisions.length) {
  console.log('  Ilk 5:');
  for (const c of collisions.slice(0, 5)) {
    console.log(`    ${c.key} →`, c.entries.map(e => `${e.ad}/${e.tur}#${e.id}`).join(', '));
  }
}

// === Eski 2 dosyayi sil ===
for (const f of ['tr_mahalleler.json', 'tr_koyler.json']) {
  const p = resolve(GEO, f);
  if (existsSync(p)) { unlinkSync(p); console.log(`Silindi: ${f}`); }
}
