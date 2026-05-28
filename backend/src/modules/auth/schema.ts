import { z } from 'zod';

const passwordSchema = z.string()
  .min(8, 'Şifre en az 8 karakter olmalıdır')
  .regex(/[a-zA-ZçğıöşüÇĞİÖŞÜ]/, 'Şifre en az bir harf içermelidir')
  .regex(/[0-9]/, 'Şifre en az bir rakam içermelidir');

export const loginSchema = z.object({
  userCode: z.string().length(6, 'Kullanıcı kodu 6 haneli olmalıdır').regex(/^\d{6}$/, 'Kullanıcı kodu sadece rakam içermelidir'),
  password: z.string().min(1, 'Şifre zorunludur'),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const setupSchema = z.object({
  password: passwordSchema,
  name: z.string().min(1).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
export type SetupInput = z.infer<typeof setupSchema>;
