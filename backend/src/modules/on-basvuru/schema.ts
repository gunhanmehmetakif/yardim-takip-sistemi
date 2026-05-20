import { z } from 'zod';
import {
  OnBasvuruDurum,
  KayitTuru,
  MedeniDurum,
  Cinsiyet,
  CalismaDurumu,
  KonutDurumu,
} from '@prisma/client';

export const createOnBasvuruSchema = z.object({
  ad_soyad: z.string().min(2, 'Ad soyad zorunludur'),
  il: z.string().min(1, 'İl zorunludur'),
  ilce: z.string().min(1, 'İlçe zorunludur'),
  telefon: z.string().optional(),
  adres: z.string().optional(),
  referans: z.string().optional(),
});
export type CreateOnBasvuruInput = z.infer<typeof createOnBasvuruSchema>;

export const listOnBasvuruSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  durum: z.nativeEnum(OnBasvuruDurum).optional(),
});
export type ListOnBasvuruInput = z.infer<typeof listOnBasvuruSchema>;

export const reddetSchema = z.object({
  red_neden: z.string().min(1, 'Red nedeni zorunludur'),
});
export type ReddetInput = z.infer<typeof reddetSchema>;

export const ihtiyacKalemiSchema = z.object({
  kalemId: z.string().min(1),
  miktar: z.number().positive(),
  tarih: z.coerce.date(),
});

export const kabulEtSchema = z.object({
  // Adım 1 — başvurudan geliyor, override edilebilir
  ad_soyad: z.string().min(2),
  telefon: z.string().optional(),
  il: z.string().min(1),
  ilce: z.string().min(1),
  adres: z.string().optional(),
  referans: z.string().optional(),
  // Adım 2 — kişisel bilgiler
  kimlik_no: z.string().min(1, 'Kimlik no zorunludur'),
  kayit_turu: z.nativeEnum(KayitTuru),
  medeni_durum: z.nativeEnum(MedeniDurum),
  cinsiyet: z.nativeEnum(Cinsiyet).optional(),
  dogum_tarihi: z.coerce.date().optional(),
  // Adım 3 — ekonomik durum
  calisma_durumu: z.nativeEnum(CalismaDurumu).optional(),
  konut_durumu: z.nativeEnum(KonutDurumu).optional(),
  aylik_gelir: z.number().int().nonnegative().optional(),
  ihtiyaclar: z.array(ihtiyacKalemiSchema).default([]),
});
export type KabulEtInput = z.infer<typeof kabulEtSchema>;
