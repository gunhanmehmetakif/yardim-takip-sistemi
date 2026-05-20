import { z } from 'zod';
import { YardimKategori, YardimBirim } from '@prisma/client';

export const createYardimKalemiSchema = z.object({
  ad: z.string().min(1, 'Kalem adı zorunludur'),
  kategori: z.nativeEnum(YardimKategori),
  birim: z.nativeEnum(YardimBirim),
});
export type CreateYardimKalemiInput = z.infer<typeof createYardimKalemiSchema>;

export const updateYardimKalemiSchema = createYardimKalemiSchema.partial();
export type UpdateYardimKalemiInput = z.infer<typeof updateYardimKalemiSchema>;
