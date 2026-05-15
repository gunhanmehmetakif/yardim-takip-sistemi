import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { logUserAction } from '../../utils/userActivityLog';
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

export async function listArchivedUsers(input: { page: number; limit: number; search?: string; organizationId?: string }) {
  const where: Prisma.UserWhereInput = { isActive: false };

  if (input.search) {
    where.OR = [
      { userCode: { contains: input.search, mode: 'insensitive' } },
      { name: { contains: input.search, mode: 'insensitive' } },
    ];
  }
  if (input.organizationId) where.organizationId = input.organizationId;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: userSelect,
      orderBy: { updatedAt: 'desc' },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    }),
    prisma.user.count({ where }),
  ]);

  return { users, total, page: input.page, limit: input.limit };
}

export async function listActivityLog(input: { page: number; limit: number; actionType?: string; organizationId?: string }) {
  const where: Prisma.UserActivityLogWhereInput = {};

  if (input.actionType) where.actionType = input.actionType;
  if (input.organizationId) where.organizationId = input.organizationId;

  const [logs, total] = await Promise.all([
    prisma.userActivityLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    }),
    prisma.userActivityLog.count({ where }),
  ]);

  return { logs, total, page: input.page, limit: input.limit };
}

export async function updateUser(id: string, input: UpdateUserInput) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError(404, 'Kullanıcı bulunamadı');
  if (user.role === 'ORG_USER') throw new AppError(403, 'Kurum kullanıcıları yalnızca kurum yöneticisi tarafından düzenlenebilir');

  return prisma.user.update({ where: { id }, data: input, select: userSelect });
}

export async function deleteUser(id: string, requesterId: string) {
  if (id === requesterId) throw new AppError(400, 'Kendi hesabınızı silemezsiniz');

  const [user, performer] = await Promise.all([
    prisma.user.findUnique({ where: { id } }),
    prisma.user.findUnique({ where: { id: requesterId } }),
  ]);
  if (!user) throw new AppError(404, 'Kullanıcı bulunamadı');
  if (!performer) throw new AppError(403, 'Yetkisiz');
  if (user.role === 'ORG_USER') throw new AppError(403, 'Kurum kullanıcıları yalnızca kurum yöneticisi tarafından silinebilir');
  if (!user.isActive) throw new AppError(400, 'Bu kullanıcı zaten arşivlenmiş');

  await prisma.$transaction([
    prisma.refreshToken.deleteMany({ where: { userId: id } }),
    prisma.user.update({ where: { id }, data: { isActive: false } }),
  ]);

  await logUserAction('DELETE', user, performer);
}

export async function restoreUser(id: string, requesterId: string) {
  const [user, performer] = await Promise.all([
    prisma.user.findUnique({ where: { id } }),
    prisma.user.findUnique({ where: { id: requesterId } }),
  ]);
  if (!user) throw new AppError(404, 'Kullanıcı bulunamadı');
  if (!performer) throw new AppError(403, 'Yetkisiz');
  if (user.role === 'ORG_USER') throw new AppError(403, 'Kurum kullanıcıları yalnızca kurum yöneticisi tarafından geri alınabilir');
  if (user.isActive) throw new AppError(400, 'Kullanıcı zaten aktif');

  await prisma.user.update({ where: { id }, data: { isActive: true } });
  await logUserAction('RESTORE', user, performer);
}

export async function toggleActivation(id: string, requesterId: string) {
  if (id === requesterId) throw new AppError(400, 'Kendi hesabınızı pasifleştiremezsiniz');

  const [user, performer] = await Promise.all([
    prisma.user.findUnique({ where: { id } }),
    prisma.user.findUnique({ where: { id: requesterId } }),
  ]);
  if (!user) throw new AppError(404, 'Kullanıcı bulunamadı');
  if (!performer) throw new AppError(403, 'Yetkisiz');
  if (user.role === 'ORG_USER') throw new AppError(403, 'Kurum kullanıcıları yalnızca kurum yöneticisi tarafından aktif/pasif yapılabilir');

  const updated = await prisma.user.update({
    where: { id },
    data: { isActive: !user.isActive },
    select: userSelect,
  });

  if (!updated.isActive) {
    await prisma.refreshToken.deleteMany({ where: { userId: id } });
  }

  await logUserAction(user.isActive ? 'DEACTIVATE' : 'ACTIVATE', user, performer);

  return updated;
}
