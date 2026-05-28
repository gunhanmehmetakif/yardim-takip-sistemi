import { z } from 'zod';

export const listYardimlarSchema = z.object({
  page:        z.coerce.number().int().positive().default(1),
  limit:       z.coerce.number().int().positive().max(100).default(20),
  kalemId:     z.string().optional(),
  startDate:   z.coerce.date().optional(),
  endDate:     z.coerce.date().optional(),
  il:          z.string().trim().min(1).optional(),
  ilce:        z.string().trim().min(1).optional(),
  mahalle_koy: z.string().trim().min(1).optional(),
});
export type ListYardimlarInput = z.infer<typeof listYardimlarSchema>;
