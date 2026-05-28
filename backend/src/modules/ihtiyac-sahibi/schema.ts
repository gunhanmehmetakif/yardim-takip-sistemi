import { z } from 'zod';
import {
  KayitTuru,
  MedeniDurum,
  Cinsiyet,
  Oncelik,
  CalismaDurumu,
  KonutDurumu,
  Yakinlik,
  IhtiyacKayitDurum,
} from '@prisma/client';

// Ortak regex sabitleri
const TELEFON_REGEX = /^0[0-9]{10}$/;
const AD_SOYAD_REGEX = /^[a-zA-ZçğıöşüÇĞİÖŞÜ\s\-\.]+$/;
const KIMLIK_REGEX = /^[a-zA-Z0-9]+$/;

// Boş stringe izin veren opsiyonel alanlar için yardımcı
const emptyToUndefined = (v: unknown) => (v === '' || v === null ? undefined : v);

export const createIhtiyacSahibiSchema = z.object({
  kimlik_no: z.string()
    .min(5, 'Kimlik no en az 5 karakter olmalıdır')
    .max(20, 'Kimlik no en fazla 20 karakter olabilir')
    .regex(KIMLIK_REGEX, 'Kimlik no sadece harf ve rakam içerebilir'),
  ad_soyad: z.string()
    .min(2, 'Ad soyad en az 2 karakter olmalıdır')
    .max(100, 'Ad soyad en fazla 100 karakter olabilir')
    .regex(AD_SOYAD_REGEX, 'Ad soyad sadece harf, boşluk ve tire içerebilir'),
  telefon: z.preprocess(
    emptyToUndefined,
    z.string().regex(TELEFON_REGEX, 'Geçerli bir telefon numarası giriniz (0XXXXXXXXXX)').optional(),
  ),
  kayit_turu: z.nativeEnum(KayitTuru),
  medeni_durum: z.nativeEnum(MedeniDurum),
  cinsiyet: z.nativeEnum(Cinsiyet).optional(),
  dogum_tarihi: z.coerce.date().optional(),
  il: z.string().min(1, 'İl zorunludur'),
  ilce: z.string().min(1, 'İlçe zorunludur'),
  mahalle_koy: z.string().min(1, 'Mahalle/Köy zorunludur').max(150),
  adres: z.preprocess(
    emptyToUndefined,
    z.string().max(500, 'Adres en fazla 500 karakter olabilir').optional(),
  ),
  calisma_durumu: z.nativeEnum(CalismaDurumu).optional(),
  konut_durumu: z.nativeEnum(KonutDurumu).optional(),
  aylik_gelir: z.number().int().nonnegative().max(10_000_000, 'Geçerli bir miktar giriniz').optional(),
  referans: z.preprocess(
    emptyToUndefined,
    z.string().max(200, 'Referans en fazla 200 karakter olabilir').optional(),
  ),
});

export type CreateIhtiyacSahibiInput = z.infer<typeof createIhtiyacSahibiSchema>;

export const updateIhtiyacSahibiSchema = createIhtiyacSahibiSchema.partial();
export type UpdateIhtiyacSahibiInput = z.infer<typeof updateIhtiyacSahibiSchema>;

export const changeOncelikSchema = z.object({
  oncelik: z.nativeEnum(Oncelik),
});
export type ChangeOncelikInput = z.infer<typeof changeOncelikSchema>;

export const listIhtiyacSahipleriSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  oncelik: z.nativeEnum(Oncelik).optional(),
  kayit_turu: z.nativeEnum(KayitTuru).optional(),
  il:          z.string().trim().min(1).optional(),
  ilce:        z.string().trim().min(1).optional(),
  mahalle_koy: z.string().trim().min(1).optional(),
});
export type ListIhtiyacSahipleriInput = z.infer<typeof listIhtiyacSahipleriSchema>;

// Backward compat alias
export const changeDurumSchema = changeOncelikSchema;
export type ChangeDurumInput = ChangeOncelikInput;

export const createHaneBireyiSchema = z.object({
  ad_soyad: z.preprocess(
    emptyToUndefined,
    z.string()
      .min(2, 'Ad soyad en az 2 karakter olmalıdır')
      .max(100, 'Ad soyad en fazla 100 karakter olabilir')
      .regex(AD_SOYAD_REGEX, 'Ad soyad sadece harf, boşluk ve tire içerebilir')
      .optional(),
  ),
  kimlik_no: z.preprocess(
    emptyToUndefined,
    z.string()
      .min(5, 'Kimlik no en az 5 karakter olmalıdır')
      .max(20, 'Kimlik no en fazla 20 karakter olabilir')
      .regex(KIMLIK_REGEX, 'Kimlik no sadece harf ve rakam içerebilir')
      .optional(),
  ),
  dogum_tarihi: z.coerce.date().optional(),
  yakinlik: z.nativeEnum(Yakinlik).optional(),
  engelli: z.boolean().default(false),
});
export type CreateHaneBireyiInput = z.infer<typeof createHaneBireyiSchema>;

export const updateHaneBireyiSchema = createHaneBireyiSchema.partial();
export type UpdateHaneBireyiInput = z.infer<typeof updateHaneBireyiSchema>;

export const createIhtiyacSchema = z.object({
  kalemId: z.string().min(1),
  miktar: z.number().positive().max(999_999, 'Miktar çok yüksek'),
  tarih: z.coerce.date(),
});
export type CreateIhtiyacInput = z.infer<typeof createIhtiyacSchema>;

export const changeIhtiyacDurumSchema = z.object({
  durum: z.nativeEnum(IhtiyacKayitDurum),
});
export type ChangeIhtiyacDurumInput = z.infer<typeof changeIhtiyacDurumSchema>;

export const createYardimSchema = z.object({
  kalemId: z.string().min(1),
  miktar: z.number().positive().max(999_999, 'Miktar çok yüksek'),
  tarih: z.coerce.date(),
});
export type CreateYardimInput = z.infer<typeof createYardimSchema>;

export const createNotSchema = z.object({
  icerik: z.string()
    .min(1, 'Not içeriği zorunludur')
    .max(2000, 'Not en fazla 2000 karakter olabilir'),
});
export type CreateNotInput = z.infer<typeof createNotSchema>;
