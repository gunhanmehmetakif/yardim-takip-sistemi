import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { generateUserCode } from '../../utils/generateUserCode';
import { logUserAction } from '../../utils/userActivityLog';
import type { AuthPayload } from '../../middlewares/auth';
import type { ListOrgUsersInput, CreateOrgUserInput, UpdateOrgUserInput, UpdatePermissionsInput } from './schema';

const userSelect = {
  id: true,
  userCode: true,
  name: true,
  role: true,
  isActive: true,
  createdAt: true,
  scope: true,
  il: true,
  ilce: true,
  organizationId: true,
  permissions: {
    select: { page: true, canView: true, canCreate: true, canEdit: true, canDelete: true },
  },
} satisfies Prisma.UserSelect;

function assertOrgAdmin(caller: AuthPayload) {
  if (!caller.organizationId) throw new AppError(403, 'Bu işlem için kurum bağlantısı gerekli');
}

export async function listUsers(caller: AuthPayload, input: ListOrgUsersInput) {
  assertOrgAdmin(caller);

  const where: Prisma.UserWhereInput = {
    organizationId: caller.organizationId,
    role: 'ORG_USER',
    isActive: true,
  };

  if (input.search) {
    where.OR = [
      { userCode: { contains: input.search, mode: 'insensitive' } },
      { name: { contains: input.search, mode: 'insensitive' } },
    ];
  }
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

export async function listArchivedUsers(caller: AuthPayload, input: ListOrgUsersInput) {
  assertOrgAdmin(caller);

  const where: Prisma.UserWhereInput = {
    organizationId: caller.organizationId,
    role: 'ORG_USER',
    isActive: false,
  };

  if (input.search) {
    where.OR = [
      { userCode: { contains: input.search, mode: 'insensitive' } },
      { name: { contains: input.search, mode: 'insensitive' } },
    ];
  }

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

export async function listActivityLog(caller: AuthPayload, input: { page: number; limit: number; actionType?: string }) {
  assertOrgAdmin(caller);

  const where: Prisma.UserActivityLogWhereInput = {
    organizationId: caller.organizationId,
    ...(input.actionType ? { actionType: input.actionType } : {}),
  };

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

export async function createUser(caller: AuthPayload, input: CreateOrgUserInput) {
  assertOrgAdmin(caller);

  const org = await prisma.organization.findUnique({ where: { id: caller.organizationId! } });
  if (!org || !org.isActive) throw new AppError(400, 'Kurumunuz pasif durumda');

  const userCode = await generateUserCode();
  const hashed = await bcrypt.hash(input.password, 10);

  return prisma.user.create({
    data: {
      userCode,
      password: hashed,
      name: input.name,
      role: 'ORG_USER',
      organizationId: caller.organizationId,
      scope: input.scope,
      il: input.il,
      ilce: input.ilce,
    },
    select: userSelect,
  });
}

export async function updateUser(caller: AuthPayload, userId: string, input: UpdateOrgUserInput) {
  assertOrgAdmin(caller);

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(404, 'Kullanıcı bulunamadı');
  if (user.organizationId !== caller.organizationId) throw new AppError(403, 'Bu kullanıcı sizin kurumunuza ait değil');
  if (user.role !== 'ORG_USER') throw new AppError(403, 'Yalnızca ORG_USER rolündeki kullanıcılar düzenlenebilir');

  if (input.isActive === false) {
    await prisma.refreshToken.deleteMany({ where: { userId } });
  }

  return prisma.user.update({
    where: { id: userId },
    data: input,
    select: userSelect,
  });
}

export async function deleteUser(caller: AuthPayload, userId: string) {
  assertOrgAdmin(caller);

  const [user, performer] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.user.findUnique({ where: { id: caller.sub } }),
  ]);
  if (!user) throw new AppError(404, 'Kullanıcı bulunamadı');
  if (!performer) throw new AppError(403, 'Yetkisiz');
  if (user.organizationId !== caller.organizationId) throw new AppError(403, 'Bu kullanıcı sizin kurumunuza ait değil');
  if (user.role !== 'ORG_USER') throw new AppError(403, 'Yalnızca ORG_USER rolündeki kullanıcılar silinebilir');
  if (!user.isActive) throw new AppError(400, 'Bu kullanıcı zaten arşivlenmiş');

  await prisma.$transaction([
    prisma.refreshToken.deleteMany({ where: { userId } }),
    prisma.userPermission.deleteMany({ where: { userId } }),
    prisma.user.update({ where: { id: userId }, data: { isActive: false } }),
  ]);

  await logUserAction('DELETE', user, performer);
}

export async function restoreUser(caller: AuthPayload, userId: string) {
  assertOrgAdmin(caller);

  const [user, performer] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.user.findUnique({ where: { id: caller.sub } }),
  ]);
  if (!user) throw new AppError(404, 'Kullanıcı bulunamadı');
  if (!performer) throw new AppError(403, 'Yetkisiz');
  if (user.organizationId !== caller.organizationId) throw new AppError(403, 'Bu kullanıcı sizin kurumunuza ait değil');
  if (user.isActive) throw new AppError(400, 'Kullanıcı zaten aktif');

  await prisma.user.update({ where: { id: userId }, data: { isActive: true } });
  await logUserAction('RESTORE', user, performer);
}

export async function getPermissions(caller: AuthPayload, userId: string) {
  assertOrgAdmin(caller);

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(404, 'Kullanıcı bulunamadı');
  if (user.organizationId !== caller.organizationId) throw new AppError(403, 'Bu kullanıcı sizin kurumunuza ait değil');

  return prisma.userPermission.findMany({ where: { userId } });
}

export async function updatePermissions(caller: AuthPayload, userId: string, input: UpdatePermissionsInput) {
  assertOrgAdmin(caller);

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(404, 'Kullanıcı bulunamadı');
  if (user.organizationId !== caller.organizationId) throw new AppError(403, 'Bu kullanıcı sizin kurumunuza ait değil');
  if (user.role !== 'ORG_USER') throw new AppError(403, 'Yalnızca ORG_USER rolündeki kullanıcıların yetkileri düzenlenebilir');

  await prisma.$transaction(
    input.permissions.map((p) =>
      prisma.userPermission.upsert({
        where: { userId_page: { userId, page: p.page } },
        create: { userId, ...p },
        update: { canView: p.canView, canCreate: p.canCreate, canEdit: p.canEdit, canDelete: p.canDelete },
      })
    )
  );

  return prisma.userPermission.findMany({ where: { userId } });
}
