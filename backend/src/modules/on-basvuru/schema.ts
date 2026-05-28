import { z } from 'zod';
import {
  OnBasvuruDurum,
  KayitTuru,
  MedeniDurum,
  Cinsiyet,
  CalismaDurumu,
  KonutDurumu,
  Oncelik,
} from '@prisma/client';

const TELEFON_REGEX = /^0[0-9]{10}$/;
const AD_SOYAD_REGEX = /^[a-zA-ZçğıöşüÇĞİÖŞÜ\s\-\.]+$/;
const KIMLIK_REGEX = /^[a-zA-Z0-9]+$/;
const emptyToUndefined = (v: unknown) => (v === '' || v === null ? undefined : v);

export const createOnBasvuruSchema = z.object({
  ad_soyad: z.string()
    .min(2, 'Ad soyad en az 2 karakter olmalıdır')
    .max(100, 'Ad soyad en fazla 100 karakter olabilir')
    .regex(AD_SOYAD_REGEX, 'Ad soyad sadece harf, boşluk ve tire içerebilir'),
  il: z.string().min(1, 'İl zorunludur'),
  ilce: z.string().min(1, 'İlçe zorunludur'),
  mahalle_koy: z.string().min(1, 'Mahalle/Köy zorunludur').max(150),
  telefon: z.preprocess(
    emptyToUndefined,
    z.string().regex(TELEFON_REGEX, 'Geçerli bir telefon numarası giriniz (0XXXXXXXXXX)').optional(),
  ),
  adres: z.preprocess(
    emptyToUndefined,
    z.string().max(500, 'Adres en fazla 500 karakter olabilir').optional(),
  ),
  referans: z.preprocess(
    emptyToUndefined,
    z.string().max(200, 'Referans en fazla 200 karakter olabilir').optional(),
  ),
  oncelik: z.nativeEnum(Oncelik).default('NORMAL'),
});
export type CreateOnBasvuruInput = z.infer<typeof createOnBasvuruSchema>;

export const listOnBasvuruSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  durum: z.nativeEnum(OnBasvuruDurum).optional(),
  il:          z.string().trim().min(1).optional(),
  ilce:        z.string().trim().min(1).optional(),
  mahalle_koy: z.string().trim().min(1).optional(),
});
export type ListOnBasvuruInput = z.infer<typeof listOnBasvuruSchema>;

export const reddetSchema = z.object({
  red_neden: z.string()
    .min(1, 'Red nedeni zorunludur')
    .max(1000, 'Red nedeni en fazla 1000 karakter olabilir'),
});
export type ReddetInput = z.infer<typeof reddetSchema>;

export const ihtiyacKalemiSchema = z.object({
  kalemId: z.string().min(1),
  miktar: z.number().positive().max(999_999, 'Miktar çok yüksek'),
  tarih: z.coerce.date(),
});

export const kabulEtSchema = z.object({
  // Adım 1 — başvurudan geliyor, override edilebilir
  ad_soyad: z.string()
    .min(2, 'Ad soyad en az 2 karakter olmalıdır')
    .max(100, 'Ad soyad en fazla 100 karakter olabilir')
    .regex(AD_SOYAD_REGEX, 'Ad soyad sadece harf, boşluk ve tire içerebilir'),
  telefon: z.preprocess(
    emptyToUndefined,
    z.string().regex(TELEFON_REGEX, 'Geçerli bir telefon numarası giriniz (0XXXXXXXXXX)').optional(),
  ),
  il: z.string().min(1),
  ilce: z.string().min(1),
  mahalle_koy: z.string().min(1, 'Mahalle/Köy zorunludur').max(150),
  adres: z.preprocess(
    emptyToUndefined,
    z.string().max(500, 'Adres en fazla 500 karakter olabilir').optional(),
  ),
  referans: z.preprocess(
    emptyToUndefined,
    z.string().max(200, 'Referans en fazla 200 karakter olabilir').optional(),
  ),
  // Adım 2 — kişisel bilgiler
  kimlik_no: z.string()
    .min(5, 'Kimlik no en az 5 karakter olmalıdır')
    .max(20, 'Kimlik no en fazla 20 karakter olabilir')
    .regex(KIMLIK_REGEX, 'Kimlik no sadece harf ve rakam içerebilir'),
  kayit_turu: z.nativeEnum(KayitTuru),
  medeni_durum: z.nativeEnum(MedeniDurum),
  cinsiyet: z.nativeEnum(Cinsiyet).optional(),
  dogum_tarihi: z.coerce.date().optional(),
  // Adım 3 — ekonomik durum
  calisma_durumu: z.nativeEnum(CalismaDurumu).optional(),
  konut_durumu: z.nativeEnum(KonutDurumu).optional(),
  aylik_gelir: z.number().int().nonnegative().max(10_000_000, 'Geçerli bir miktar giriniz').optional(),
  ihtiyaclar: z.array(ihtiyacKalemiSchema).default([]),
  oncelik: z.nativeEnum(Oncelik).default('NORMAL'),
});
export type KabulEtInput = z.infer<typeof kabulEtSchema>;
