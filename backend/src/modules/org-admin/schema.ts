import { z } from 'zod';
import { GeoScope } from '@prisma/client';

const passwordSchema = z.string()
  .min(8, 'Şifre en az 8 karakter olmalıdır')
  .regex(/[a-zA-ZçğıöşüÇĞİÖŞÜ]/, 'Şifre en az bir harf içermelidir')
  .regex(/[0-9]/, 'Şifre en az bir rakam içermelidir');

export const listOrgUsersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  isActive: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});

export const createOrgUserSchema = z.object({
  name: z.string().min(1, 'İsim zorunludur').max(100, 'İsim en fazla 100 karakter olabilir'),
  password: passwordSchema,
  scope: z.nativeEnum(GeoScope).default(GeoScope.NATIONAL),
  il: z.string().optional(),
  ilce: z.string().optional(),
}).refine((data) => {
  if (data.scope === 'CITY' || data.scope === 'DISTRICT') return !!data.il;
  return true;
}, { message: 'Şehir veya ilçe kapsamı için il zorunludur', path: ['il'] }).refine((data) => {
  if (data.scope === 'DISTRICT') return !!data.ilce;
  return true;
}, { message: 'İlçe kapsamı için ilçe zorunludur', path: ['ilce'] });

export const updateOrgUserSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  isActive: z.boolean().optional(),
  scope: z.nativeEnum(GeoScope).optional(),
  il: z.string().optional(),
  ilce: z.string().optional(),
});

export const updatePermissionsSchema = z.object({
  permissions: z.array(z.object({
    page: z.string().min(1),
    canView: z.boolean().default(false),
    canCreate: z.boolean().default(false),
    canEdit: z.boolean().default(false),
    canDelete: z.boolean().default(false),
  })),
});

export type ListOrgUsersInput = z.infer<typeof listOrgUsersSchema>;
export type CreateOrgUserInput = z.infer<typeof createOrgUserSchema>;
export type UpdateOrgUserInput = z.infer<typeof updateOrgUserSchema>;
export type UpdatePermissionsInput = z.infer<typeof updatePermissionsSchema>;
