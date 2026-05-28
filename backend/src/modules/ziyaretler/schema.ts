import { z } from 'zod';
import { kabulEtSchema, reddetSchema } from '../on-basvuru/schema';

export const listAktifSchema = z.object({
  page:        z.coerce.number().int().positive().default(1),
  limit:       z.coerce.number().int().positive().max(100).default(50),
  hedefTip:    z.enum(['ON_BASVURU', 'IHTIYAC_SAHIBI']).optional(),
  onlyMine:    z.coerce.boolean().optional(),
  il:          z.string().trim().min(1).optional(),
  ilce:        z.string().trim().min(1).optional(),
  mahalle_koy: z.string().trim().min(1).optional(),
});
export type ListAktifInput = z.infer<typeof listAktifSchema>;

export const listGecmisSchema = z.object({
  page:        z.coerce.number().int().positive().default(1),
  limit:       z.coerce.number().int().positive().max(100).default(20),
  hedefTip:    z.enum(['ON_BASVURU', 'IHTIYAC_SAHIBI']).optional(),
  sonuc:       z.enum(['VERILDI', 'KABUL', 'RED']).optional(),
  onlyMine:    z.coerce.boolean().optional(),
  il:          z.string().trim().min(1).optional(),
  ilce:        z.string().trim().min(1).optional(),
  mahalle_koy: z.string().trim().min(1).optional(),
});
export type ListGecmisInput = z.infer<typeof listGecmisSchema>;

export const secilebilirOnBasvuruSchema = z.object({
  page:        z.coerce.number().int().positive().default(1),
  limit:       z.coerce.number().int().positive().max(100).default(50),
  search:      z.string().optional(),
  il:          z.string().trim().min(1).optional(),
  ilce:        z.string().trim().min(1).optional(),
  mahalle_koy: z.string().trim().min(1).optional(),
});
export type SecilebilirOnBasvuruInput = z.infer<typeof secilebilirOnBasvuruSchema>;

export const secilebilirIhtiyaclarSchema = z.object({
  page:        z.coerce.number().int().positive().default(1),
  limit:       z.coerce.number().int().positive().max(100).default(50),
  search:      z.string().optional(),
  kalemId:     z.string().optional(),
  il:          z.string().trim().min(1).optional(),
  ilce:        z.string().trim().min(1).optional(),
  mahalle_koy: z.string().trim().min(1).optional(),
});
export type SecilebilirIhtiyaclarInput = z.infer<typeof secilebilirIhtiyaclarSchema>;

export const ekleOnBasvuruSchema = z.object({
  onBasvuruIds: z.array(z.string().min(1)).min(1, 'En az bir ön başvuru seçiniz'),
});
export type EkleOnBasvuruInput = z.infer<typeof ekleOnBasvuruSchema>;

export const ekleIhtiyacSchema = z.object({
  ihtiyacSahibiId: z.string().min(1),
  ihtiyacIds: z.array(z.string().min(1)).min(1, 'En az bir ihtiyaç seçiniz'),
});
export type EkleIhtiyacInput = z.infer<typeof ekleIhtiyacSchema>;

export { kabulEtSchema, reddetSchema };
export type { KabulEtInput, ReddetInput } from '../on-basvuru/schema';
