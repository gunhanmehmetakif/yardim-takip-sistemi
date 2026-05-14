import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { generateUserCode } from '../../utils/generateUserCode';
import type { CreateOrgInput, UpdateOrgInput, ListOrgInput, CreateOrgAdminInput } from './schema';

export async function listOrganizations(input: ListOrgInput) {
  const where: Prisma.OrganizationWhereInput = {};

  if (input.search) {
    where.OR = [
      { name: { contains: input.search, mode: 'insensitive' } },
      { slug: { contains: input.search, mode: 'insensitive' } },
    ];
  }
  if (input.isActive !== undefined) where.isActive = input.isActive;

  const [organizations, total] = await Promise.all([
    prisma.organization.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
      include: { _count: { select: { users: true } } },
    }),
    prisma.organization.count({ where }),
  ]);

  return { organizations, total, page: input.page, limit: input.limit };
}

export async function getOrganization(id: string) {
  const org = await prisma.organization.findUnique({
    where: { id },
    include: {
      _count: { select: { users: true } },
      users: {
        select: {
          id: true,
          userCode: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          scope: true,
          il: true,
          ilce: true,
        },
        orderBy: [{ role: 'asc' }, { createdAt: 'desc' }],
      },
    },
  });
  if (!org) throw new AppError(404, 'Kurum bulunamadı');
  return org;
}

export async function createOrganization(input: CreateOrgInput) {
  const existing = await prisma.organization.findUnique({ where: { slug: input.slug } });
  if (existing) throw new AppError(409, 'Bu slug zaten kullanımda');

  return prisma.organization.create({ data: input });
}

export async function updateOrganization(id: string, input: UpdateOrgInput) {
  const org = await prisma.organization.findUnique({ where: { id } });
  if (!org) throw new AppError(404, 'Kurum bulunamadı');

  if (input.isActive === false) {
    // Kurumu pasifleştirince tüm kullanıcıların oturumlarını sonlandır
    const users = await prisma.user.findMany({ where: { organizationId: id }, select: { id: true } });
    const userIds = users.map((u) => u.id);
    if (userIds.length > 0) {
      await prisma.refreshToken.deleteMany({ where: { userId: { in: userIds } } });
    }
  }

  return prisma.organization.update({ where: { id }, data: input });
}

export async function deleteOrganization(id: string) {
  const org = await prisma.organization.findUnique({ where: { id } });
  if (!org) throw new AppError(404, 'Kurum bulunamadı');

  const userCount = await prisma.user.count({ where: { organizationId: id } });
  if (userCount > 0) throw new AppError(400, 'Kullanıcısı olan kurum silinemez. Önce kullanıcıları kaldırın.');

  await prisma.organization.delete({ where: { id } });
}

export async function createOrgAdmin(orgId: string, input: CreateOrgAdminInput) {
  const org = await prisma.organization.findUnique({ where: { id: orgId } });
  if (!org) throw new AppError(404, 'Kurum bulunamadı');
  if (!org.isActive) throw new AppError(400, 'Pasif kuruma kullanıcı eklenemez');

  const userCode = await generateUserCode();
  const hashed = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: {
      userCode,
      password: hashed,
      name: input.name,
      role: 'ORG_ADMIN',
      organizationId: orgId,
      scope: 'NATIONAL',
    },
    select: {
      id: true,
      userCode: true,
      name: true,
      role: true,
      isActive: true,
      createdAt: true,
      organizationId: true,
      scope: true,
    },
  });

  return user;
}

export async function listOrgUsers(orgId: string) {
  const org = await prisma.organization.findUnique({ where: { id: orgId } });
  if (!org) throw new AppError(404, 'Kurum bulunamadı');

  return prisma.user.findMany({
    where: { organizationId: orgId },
    select: {
      id: true,
      userCode: true,
      name: true,
      role: true,
      isActive: true,
      createdAt: true,
      scope: true,
      il: true,
      ilce: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}
