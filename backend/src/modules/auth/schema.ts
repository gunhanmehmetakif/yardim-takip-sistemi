import { z } from 'zod';

export const loginSchema = z.object({
  userCode: z.string().length(6, 'Kullanıcı kodu 6 haneli olmalıdır').regex(/^\d{6}$/, 'Kullanıcı kodu sadece rakam içermelidir'),
  password: z.string().min(1, 'Şifre zorunludur'),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const setupSchema = z.object({
  password: z.string().min(8, 'Şifre en az 8 karakter olmalıdır'),
  name: z.string().min(1).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
export type SetupInput = z.infer<typeof setupSchema>;
