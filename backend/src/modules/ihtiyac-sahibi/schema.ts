import { z } from 'zod';
import {
  KayitTuru,
  MedeniDurum,
  Cinsiyet,
  IhtiyacDurum,
  CalismaDurumu,
  KonutDurumu,
  Yakinlik,
  YardimTip,
} from '@prisma/client';

export const createIhtiyacSahibiSchema = z.object({
  kimlik_no: z.string().min(1, 'Kimlik no zorunludur'),
  ad_soyad: z.string().min(2, 'Ad soyad zorunludur'),
  telefon: z.string().optional(),
  kayit_turu: z.nativeEnum(KayitTuru),
  medeni_durum: z.nativeEnum(MedeniDurum),
  cinsiyet: z.nativeEnum(Cinsiyet).optional(),
  dogum_tarihi: z.coerce.date().optional(),
  il: z.string().min(1, 'İl zorunludur'),
  ilce: z.string().optional(),
  adres: z.string().optional(),
  calisma_durumu: z.nativeEnum(CalismaDurumu).optional(),
  konut_durumu: z.nativeEnum(KonutDurumu).optional(),
  aylik_gelir: z.number().int().nonnegative().optional(),
  referans: z.string().optional(),
});

export type CreateIhtiyacSahibiInput = z.infer<typeof createIhtiyacSahibiSchema>;

export const updateIhtiyacSahibiSchema = createIhtiyacSahibiSchema.partial();
export type UpdateIhtiyacSahibiInput = z.infer<typeof updateIhtiyacSahibiSchema>;

export const changeDurumSchema = z.object({
  durum: z.nativeEnum(IhtiyacDurum),
});
export type ChangeDurumInput = z.infer<typeof changeDurumSchema>;

export const listIhtiyacSahipleriSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  durum: z.nativeEnum(IhtiyacDurum).optional(),
  kayit_turu: z.nativeEnum(KayitTuru).optional(),
});
export type ListIhtiyacSahipleriInput = z.infer<typeof listIhtiyacSahipleriSchema>;

export const createHaneBireyiSchema = z.object({
  ad_soyad: z.string().optional(),
  kimlik_no: z.string().optional(),
  dogum_tarihi: z.coerce.date().optional(),
  yakinlik: z.nativeEnum(Yakinlik).optional(),
  engelli: z.boolean().default(false),
});
export type CreateHaneBireyiInput = z.infer<typeof createHaneBireyiSchema>;

export const updateHaneBireyiSchema = createHaneBireyiSchema.partial();
export type UpdateHaneBireyiInput = z.infer<typeof updateHaneBireyiSchema>;

export const createYardimSchema = z.object({
  kalemId: z.string().min(1),
  tip: z.nativeEnum(YardimTip),
  miktar: z.number().positive(),
  tarih: z.coerce.date(),
});
export type CreateYardimInput = z.infer<typeof createYardimSchema>;

export const createNotSchema = z.object({
  icerik: z.string().min(1, 'Not içeriği zorunludur'),
});
export type CreateNotInput = z.infer<typeof createNotSchema>;
