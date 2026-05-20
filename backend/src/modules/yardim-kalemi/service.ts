import prisma from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import type { AuthPayload } from '../../middlewares/auth';
import type { CreateYardimKalemiInput, UpdateYardimKalemiInput } from './schema';

function assertOrgAdmin(caller: AuthPayload) {
  if (!caller.organizationId) throw new AppError(403, 'Bu işlem için kurum üyesi olmanız gerekir');
}

export async function listYardimKalemleri(caller: AuthPayload) {
  assertOrgAdmin(caller);
  return prisma.yardimKalemi.findMany({
    where: { organizationId: caller.organizationId! },
    orderBy: [{ aktif: 'desc' }, { kategori: 'asc' }, { ad: 'asc' }],
  });
}

export async function createYardimKalemi(caller: AuthPayload, input: CreateYardimKalemiInput) {
  assertOrgAdmin(caller);
  return prisma.yardimKalemi.create({
    data: { ...input, organizationId: caller.organizationId! },
  });
}

export async function updateYardimKalemi(caller: AuthPayload, id: string, input: UpdateYardimKalemiInput) {
  assertOrgAdmin(caller);
  const kalem = await prisma.yardimKalemi.findUnique({ where: { id } });
  if (!kalem || kalem.organizationId !== caller.organizationId) throw new AppError(404, 'Yardım kalemi bulunamadı');
  return prisma.yardimKalemi.update({ where: { id }, data: input });
}

export async function toggleYardimKalemi(caller: AuthPayload, id: string) {
  assertOrgAdmin(caller);
  const kalem = await prisma.yardimKalemi.findUnique({ where: { id } });
  if (!kalem || kalem.organizationId !== caller.organizationId) throw new AppError(404, 'Yardım kalemi bulunamadı');
  return prisma.yardimKalemi.update({ where: { id }, data: { aktif: !kalem.aktif } });
}
