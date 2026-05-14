import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import type { ListUsersInput, UpdateUserInput } from './schema';

const userSelect = {
  id: true,
  userCode: true,
  name: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  organizationId: true,
  organization: { select: { id: true, name: true } },
  scope: true,
  il: true,
  ilce: true,
} satisfies Prisma.UserSelect;

export async function listUsers(input: ListUsersInput) {
  const where: Prisma.UserWhereInput = {};

  if (input.search) {
    where.OR = [
      { userCode: { contains: input.search, mode: 'insensitive' } },
      { name: { contains: input.search, mode: 'insensitive' } },
    ];
  }
  if (input.role !== undefined) where.role = input.role;
  if (input.isActive !== undefined) where.isActive = input.isActive;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: userSelect,
      orderBy: { createdAt: 'desc' },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    }),
    prisma.user.count({ where }),
  ]);

  return { users, total, page: input.page, limit: input.limit };
}

export async function updateUser(id: string, input: UpdateUserInput) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError(404, 'Kullanıcı bulunamadı');

  return prisma.user.update({ where: { id }, data: input, select: userSelect });
}

export async function deleteUser(id: string, requesterId: string) {
  if (id === requesterId) throw new AppError(400, 'Kendi hesabınızı silemezsiniz');

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError(404, 'Kullanıcı bulunamadı');

  await prisma.$transaction([
    prisma.refreshToken.deleteMany({ where: { userId: id } }),
    prisma.user.update({
      where: { id },
      data: { isActive: false, userCode: `deleted_${Date.now()}_${user.userCode}` },
    }),
  ]);
}

export async function toggleActivation(id: string, requesterId: string) {
  if (id === requesterId) throw new AppError(400, 'Kendi hesabınızı pasifleştiremezsiniz');

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError(404, 'Kullanıcı bulunamadı');

  const updated = await prisma.user.update({
    where: { id },
    data: { isActive: !user.isActive },
    select: userSelect,
  });

  if (!updated.isActive) {
    await prisma.refreshToken.deleteMany({ where: { userId: id } });
  }

  return updated;
}
