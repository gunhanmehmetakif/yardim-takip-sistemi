import { z } from 'zod';
import { GeoScope } from '@prisma/client';

const passwordSchema = z.string()
  .min(8, 'Şifre en az 8 karakter olmalıdır')
  .regex(/[a-zA-ZçğıöşüÇĞİÖŞÜ]/, 'Şifre en az bir harf içermelidir')
  .regex(/[0-9]/, 'Şifre en az bir rakam içermelidir');

export const createOrgSchema = z.object({
  name: z.string().min(1, 'Kurum adı zorunludur').max(200, 'Kurum adı en fazla 200 karakter olabilir'),
  slug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/, 'Slug sadece küçük harf, rakam ve tire içerebilir'),
});

export const updateOrgSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  isActive: z.boolean().optional(),
});

export const listOrgSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  isActive: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});

export const createOrgAdminSchema = z.object({
  name: z.string().min(1, 'İsim zorunludur').max(100, 'İsim en fazla 100 karakter olabilir'),
  password: passwordSchema,
});

export type CreateOrgInput = z.infer<typeof createOrgSchema>;
export type UpdateOrgInput = z.infer<typeof updateOrgSchema>;
export type ListOrgInput = z.infer<typeof listOrgSchema>;
export type CreateOrgAdminInput = z.infer<typeof createOrgAdminSchema>;
