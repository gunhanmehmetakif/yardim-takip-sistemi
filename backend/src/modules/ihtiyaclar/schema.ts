import { z } from 'zod';
import { Oncelik, IhtiyacKayitDurum } from '@prisma/client';

export const listIhtiyaclarSchema = z.object({
  page:        z.coerce.number().int().positive().default(1),
  limit:       z.coerce.number().int().positive().max(100).default(20),
  kalemId:     z.string().optional(),
  oncelik:     z.nativeEnum(Oncelik).optional(),
  durum:       z.nativeEnum(IhtiyacKayitDurum).optional(),
  il:          z.string().trim().min(1).optional(),
  ilce:        z.string().trim().min(1).optional(),
  mahalle_koy: z.string().trim().min(1).optional(),
});
export type ListIhtiyaclarInput = z.infer<typeof listIhtiyaclarSchema>;

export const changeIhtiyacDurumSchema = z.object({
  durum: z.nativeEnum(IhtiyacKayitDurum),
});
export type ChangeIhtiyacDurumInput = z.infer<typeof changeIhtiyacDurumSchema>;
