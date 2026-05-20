import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { geoWhere } from '../../utils/geoFilter';
import type { AuthPayload } from '../../middlewares/auth';
import type {
  CreateIhtiyacSahibiInput,
  UpdateIhtiyacSahibiInput,
  ChangeDurumInput,
  ListIhtiyacSahipleriInput,
  CreateHaneBireyiInput,
  UpdateHaneBireyiInput,
  CreateYardimInput,
  CreateNotInput,
} from './schema';

const detailInclude = {
  createdBy: { select: { id: true, name: true, userCode: true } },
  haneBireyleri: { orderBy: { createdAt: 'asc' as const } },
  yardimlar: {
    include: { kalem: true, ekleyenUser: { select: { id: true, name: true, userCode: true } } },
    orderBy: { tarih: 'desc' as const },
  },
  notlar: {
    include: { user: { select: { id: true, name: true, userCode: true } } },
    orderBy: { createdAt: 'desc' as const },
  },
};

function assertOrgMember(caller: AuthPayload) {
  if (!caller.organizationId) throw new AppError(403, 'Bu işlem için kurum üyesi olmanız gerekir');
}

async function assertOwnership(id: string, caller: AuthPayload) {
  const record = await prisma.ihtiyacSahibi.findUnique({ where: { id }, select: { organizationId: true } });
  if (!record) throw new AppError(404, 'İhtiyaç sahibi bulunamadı');
  if (record.organizationId !== caller.organizationId) throw new AppError(403, 'Bu kayda erişim yetkiniz yok');
  return record;
}

export async function listIhtiyacSahipleri(caller: AuthPayload, input: ListIhtiyacSahipleriInput) {
  assertOrgMember(caller);
  const { page, limit, search, durum, kayit_turu } = input;
  const skip = (page - 1) * limit;

  const where: Prisma.IhtiyacSahibiWhereInput = {
    ...geoWhere(caller),
    ...(search
      ? {
          OR: [
            { ad_soyad: { contains: search, mode: 'insensitive' } },
            { kimlik_no: { contains: search } },
          ],
        }
      : {}),
    ...(durum ? { durum } : {}),
    ...(kayit_turu ? { kayit_turu } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.ihtiyacSahibi.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        kimlik_no: true,
        ad_soyad: true,
        telefon: true,
        kayit_turu: true,
        durum: true,
        il: true,
        ilce: true,
        createdAt: true,
      },
    }),
    prisma.ihtiyacSahibi.count({ where }),
  ]);

  return { items, total, page, limit };
}

export async function createIhtiyacSahibi(caller: AuthPayload, input: CreateIhtiyacSahibiInput) {
  assertOrgMember(caller);
  return prisma.ihtiyacSahibi.create({
    data: { ...input, organizationId: caller.organizationId!, createdByUserId: caller.sub },
  });
}

export async function getIhtiyacSahibi(caller: AuthPayload, id: string) {
  assertOrgMember(caller);
  await assertOwnership(id, caller);
  return prisma.ihtiyacSahibi.findUnique({ where: { id }, include: detailInclude });
}

export async function updateIhtiyacSahibi(caller: AuthPayload, id: string, input: UpdateIhtiyacSahibiInput) {
  assertOrgMember(caller);
  await assertOwnership(id, caller);
  return prisma.ihtiyacSahibi.update({ where: { id }, data: input });
}

export async function changeDurum(caller: AuthPayload, id: string, input: ChangeDurumInput) {
  assertOrgMember(caller);
  await assertOwnership(id, caller);
  return prisma.ihtiyacSahibi.update({ where: { id }, data: { durum: input.durum } });
}

// Hane bireyleri
export async function addHaneBireyi(caller: AuthPayload, ihtiyacSahibiId: string, input: CreateHaneBireyiInput) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  return prisma.haneBireyi.create({ data: { ...input, ihtiyacSahibiId } });
}

export async function updateHaneBireyi(caller: AuthPayload, ihtiyacSahibiId: string, bireyId: string, input: UpdateHaneBireyiInput) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  const birey = await prisma.haneBireyi.findUnique({ where: { id: bireyId } });
  if (!birey || birey.ihtiyacSahibiId !== ihtiyacSahibiId) throw new AppError(404, 'Hane bireyi bulunamadı');
  return prisma.haneBireyi.update({ where: { id: bireyId }, data: input });
}

export async function deleteHaneBireyi(caller: AuthPayload, ihtiyacSahibiId: string, bireyId: string) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  const birey = await prisma.haneBireyi.findUnique({ where: { id: bireyId } });
  if (!birey || birey.ihtiyacSahibiId !== ihtiyacSahibiId) throw new AppError(404, 'Hane bireyi bulunamadı');
  await prisma.haneBireyi.delete({ where: { id: bireyId } });
}

// Yardımlar
export async function listYardimlar(caller: AuthPayload, ihtiyacSahibiId: string) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  return prisma.yardim.findMany({
    where: { ihtiyacSahibiId },
    include: { kalem: true, ekleyenUser: { select: { id: true, name: true, userCode: true } } },
    orderBy: { tarih: 'desc' },
  });
}

export async function addYardim(caller: AuthPayload, ihtiyacSahibiId: string, input: CreateYardimInput) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  const kalem = await prisma.yardimKalemi.findUnique({ where: { id: input.kalemId } });
  if (!kalem || kalem.organizationId !== caller.organizationId) throw new AppError(404, 'Yardım kalemi bulunamadı');
  if (!kalem.aktif) throw new AppError(400, 'Bu yardım kalemi artık aktif değil');
  return prisma.yardim.create({
    data: {
      ihtiyacSahibiId,
      kalemId: input.kalemId,
      tip: input.tip,
      miktar: input.miktar,
      tarih: input.tarih,
      ekleyenUserId: caller.sub,
    },
    include: { kalem: true, ekleyenUser: { select: { id: true, name: true, userCode: true } } },
  });
}

export async function deleteYardim(caller: AuthPayload, ihtiyacSahibiId: string, yardimId: string) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  const yardim = await prisma.yardim.findUnique({ where: { id: yardimId } });
  if (!yardim || yardim.ihtiyacSahibiId !== ihtiyacSahibiId) throw new AppError(404, 'Yardım kaydı bulunamadı');
  await prisma.yardim.delete({ where: { id: yardimId } });
}

// Notlar
export async function listNotlar(caller: AuthPayload, ihtiyacSahibiId: string) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  return prisma.ihtiyacNotu.findMany({
    where: { ihtiyacSahibiId },
    include: { user: { select: { id: true, name: true, userCode: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function addNot(caller: AuthPayload, ihtiyacSahibiId: string, input: CreateNotInput) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  return prisma.ihtiyacNotu.create({
    data: { ihtiyacSahibiId, userId: caller.sub, icerik: input.icerik },
    include: { user: { select: { id: true, name: true, userCode: true } } },
  });
}

export async function deleteNot(caller: AuthPayload, ihtiyacSahibiId: string, notId: string) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  const not = await prisma.ihtiyacNotu.findUnique({ where: { id: notId } });
  if (!not || not.ihtiyacSahibiId !== ihtiyacSahibiId) throw new AppError(404, 'Not bulunamadı');
  await prisma.ihtiyacNotu.delete({ where: { id: notId } });
}
