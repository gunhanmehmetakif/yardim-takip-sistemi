import bcrypt from 'bcryptjs';
import prisma from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import type { UpdateProfileInput, ChangePasswordInput } from './schema';

const userSelect = {
  id: true,
  userCode: true,
  name: true,
  role: true,
  isActive: true,
  createdAt: true,
  organizationId: true,
  organization: { select: { id: true, name: true, slug: true } },
  scope: true,
  il: true,
  ilce: true,
  permissions: {
    select: { page: true, canView: true, canCreate: true, canEdit: true, canDelete: true },
  },
};

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: userSelect });
  if (!user) throw new AppError(404, 'Kullanıcı bulunamadı');
  return user;
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  return prisma.user.update({ where: { id: userId }, data: input, select: userSelect });
}

export async function changePassword(userId: string, input: ChangePasswordInput) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(404, 'Kullanıcı bulunamadı');

  const valid = await bcrypt.compare(input.currentPassword, user.password);
  if (!valid) throw new AppError(400, 'Mevcut şifre hatalı');

  const hashed = await bcrypt.hash(input.newPassword, 10);
  await prisma.user.update({ where: { id: userId }, data: { password: hashed } });
  await prisma.refreshToken.deleteMany({ where: { userId } });
}
