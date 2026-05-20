import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { geoWhere } from '../../utils/geoFilter';
import type { AuthPayload } from '../../middlewares/auth';
import type {
  CreateOnBasvuruInput,
  ListOnBasvuruInput,
  ReddetInput,
  KabulEtInput,
} from './schema';

function assertOrgMember(caller: AuthPayload) {
  if (!caller.organizationId) throw new AppError(403, 'Bu işlem için kurum üyesi olmanız gerekir');
}

async function assertOwnership(id: string, caller: AuthPayload) {
  const record = await prisma.onBasvuru.findUnique({ where: { id }, select: { organizationId: true } });
  if (!record) throw new AppError(404, 'Ön başvuru bulunamadı');
  if (record.organizationId !== caller.organizationId) throw new AppError(403, 'Bu kayda erişim yetkiniz yok');
  return record;
}

export async function listOnBasvurular(caller: AuthPayload, input: ListOnBasvuruInput) {
  assertOrgMember(caller);
  const { page, limit, search, durum } = input;
  const skip = (page - 1) * limit;

  const where: Prisma.OnBasvuruWhereInput = {
    ...geoWhere(caller),
    ...(search
      ? { ad_soyad: { contains: search, mode: 'insensitive' } }
      : {}),
    ...(durum ? { durum } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.onBasvuru.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        ad_soyad: true,
        telefon: true,
        il: true,
        ilce: true,
        referans: true,
        durum: true,
        createdAt: true,
      },
    }),
    prisma.onBasvuru.count({ where }),
  ]);

  return { items, total, page, limit };
}

export async function createOnBasvuru(caller: AuthPayload, input: CreateOnBasvuruInput) {
  assertOrgMember(caller);
  return prisma.onBasvuru.create({
    data: { ...input, organizationId: caller.organizationId! },
  });
}

export async function getOnBasvuru(caller: AuthPayload, id: string) {
  assertOrgMember(caller);
  await assertOwnership(id, caller);
  return prisma.onBasvuru.findUnique({ where: { id } });
}

export async function reddetOnBasvuru(caller: AuthPayload, id: string, input: ReddetInput) {
  assertOrgMember(caller);
  const record = await prisma.onBasvuru.findUnique({ where: { id }, select: { organizationId: true, durum: true } });
  if (!record) throw new AppError(404, 'Ön başvuru bulunamadı');
  if (record.organizationId !== caller.organizationId) throw new AppError(403, 'Bu kayda erişim yetkiniz yok');
  if (record.durum === 'KABUL') throw new AppError(400, 'Kabul edilmiş başvuru reddedilemez');
  return prisma.onBasvuru.update({
    where: { id },
    data: { durum: 'RED', red_neden: input.red_neden },
  });
}

export async function kabulEtOnBasvuru(caller: AuthPayload, id: string, input: KabulEtInput) {
  assertOrgMember(caller);
  const record = await prisma.onBasvuru.findUnique({ where: { id }, select: { organizationId: true, durum: true } });
  if (!record) throw new AppError(404, 'Ön başvuru bulunamadı');
  if (record.organizationId !== caller.organizationId) throw new AppError(403, 'Bu kayda erişim yetkiniz yok');
  if (record.durum === 'KABUL') throw new AppError(400, 'Bu başvuru zaten kabul edilmiş');

  const { ad_soyad, telefon, il, ilce, adres, referans, ihtiyaclar, ...kisiselBilgiler } = input;

  const [ihtiyacSahibi, onBasvuru] = await prisma.$transaction(async (tx) => {
    const yeni = await tx.ihtiyacSahibi.create({
      data: {
        organizationId: caller.organizationId!,
        createdByUserId: caller.sub,
        ad_soyad,
        telefon,
        il,
        ilce,
        adres,
        referans,
        ...kisiselBilgiler,
      },
    });

    if (ihtiyaclar.length > 0) {
      const kalemIds = ihtiyaclar.map((i) => i.kalemId);
      const kalemleri = await tx.yardimKalemi.findMany({
        where: { id: { in: kalemIds }, organizationId: caller.organizationId!, aktif: true },
      });
      if (kalemleri.length !== kalemIds.length) {
        throw new AppError(400, 'Geçersiz veya pasif yardım kalemi seçildi');
      }
      await tx.yardim.createMany({
        data: ihtiyaclar.map((i) => ({
          ihtiyacSahibiId: yeni.id,
          kalemId: i.kalemId,
          tip: 'IHTIYAC' as const,
          miktar: i.miktar,
          tarih: i.tarih,
          ekleyenUserId: caller.sub,
        })),
      });
    }

    const guncellenmis = await tx.onBasvuru.update({
      where: { id },
      data: { durum: 'KABUL', ihtiyacSahibiId: yeni.id },
    });
    return [yeni, guncellenmis];
  });

  return { ihtiyacSahibi, onBasvuru };
}

export async function deleteOnBasvuru(caller: AuthPayload, id: string) {
  assertOrgMember(caller);
  const record = await prisma.onBasvuru.findUnique({ where: { id }, select: { organizationId: true, durum: true } });
  if (!record) throw new AppError(404, 'Ön başvuru bulunamadı');
  if (record.organizationId !== caller.organizationId) throw new AppError(403, 'Bu kayda erişim yetkiniz yok');
  if (record.durum === 'KABUL') throw new AppError(400, 'Kabul edilmiş başvuru silinemez');
  await prisma.onBasvuru.delete({ where: { id } });
}
