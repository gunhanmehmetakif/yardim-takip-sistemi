import { z } from 'zod';
import { GeoScope } from '@prisma/client';

export const createOrgSchema = z.object({
  name: z.string().min(1, 'Kurum adı zorunludur'),
  slug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/, 'Slug sadece küçük harf, rakam ve tire içerebilir'),
});

export const updateOrgSchema = z.object({
  name: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
});

export const listOrgSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  isActive: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});

export const createOrgAdminSchema = z.object({
  name: z.string().min(1, 'İsim zorunludur'),
  password: z.string().min(8, 'Şifre en az 8 karakter olmalıdır'),
});

export type CreateOrgInput = z.infer<typeof createOrgSchema>;
export type UpdateOrgInput = z.infer<typeof updateOrgSchema>;
export type ListOrgInput = z.infer<typeof listOrgSchema>;
export type CreateOrgAdminInput = z.infer<typeof createOrgAdminSchema>;
