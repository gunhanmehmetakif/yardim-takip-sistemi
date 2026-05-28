import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import type { AuthPayload } from '../../middlewares/auth';
import type { ListIhtiyaclarInput, ChangeIhtiyacDurumInput } from './schema';

function assertOrgMember(caller: AuthPayload) {
  if (!caller.organizationId) throw new AppError(403, 'Bu işlem için kurum üyesi olmanız gerekir');
}

function ihtiyacSahibiGeoWhere(caller: AuthPayload): Prisma.IhtiyacSahibiWhereInput {
  const base: Prisma.IhtiyacSahibiWhereInput = { organizationId: caller.organizationId! };
  if (caller.role === 'ORG_ADMIN') return base;
  if (caller.scope === 'CITY') return { ...base, il: caller.il };
  if (caller.scope === 'DISTRICT') return { ...base, il: caller.il, ilce: caller.ilce };
  return base;
}

const ihtiyacInclude = {
  kalem: true,
  ekleyenUser: { select: { id: true, name: true, userCode: true } },
  ihtiyacSahibi: {
    select: { id: true, ad_soyad: true, oncelik: true, il: true, ilce: true, mahalle_koy: true },
  },
} satisfies Prisma.IhtiyacInclude;

export async function listIhtiyaclar(caller: AuthPayload, input: ListIhtiyaclarInput) {
  assertOrgMember(caller);
  const { page, limit, kalemId, oncelik, durum, il, ilce, mahalle_koy } = input;
  const skip = (page - 1) * limit;

  // Konum filtreleri ihtiyacSahibi where üzerinde geoWhere baseline'ına eklenir.
  const where: Prisma.IhtiyacWhereInput = {
    ihtiyacSahibi: {
      ...ihtiyacSahibiGeoWhere(caller),
      ...(oncelik ? { oncelik } : {}),
      ...(il ? { il } : {}),
      ...(ilce ? { ilce } : {}),
      ...(mahalle_koy ? { mahalle_koy } : {}),
    },
    ...(kalemId ? { kalemId } : {}),
    ...(durum ? { durum } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.ihtiyac.findMany({
      where,
      skip,
      take: limit,
      orderBy: { ihtiyacSahibi: { oncelik: 'asc' } },
      include: ihtiyacInclude,
    }),
    prisma.ihtiyac.count({ where }),
  ]);

  return { items, total, page, limit };
}

export async function getKalemOzeti(caller: AuthPayload) {
  assertOrgMember(caller);

  // Önce geo kapsamındaki ihtiyaç sahibi id'lerini çek (groupBy nested where sorununu bypass eder)
  const sahipler = await prisma.ihtiyacSahibi.findMany({
    where: ihtiyacSahibiGeoWhere(caller),
    select: { id: true },
  });
  const sahipIds = sahipler.map((s) => s.id);

  const grouped = await prisma.ihtiyac.groupBy({
    by: ['kalemId'],
    where: {
      durum: 'BEKLEMEDE',
      ihtiyacSahibiId: { in: sahipIds },
    },
    _count: { id: true },
    orderBy: { _count: { id: 'desc' } },
  });

  if (grouped.length === 0) return [];

  const kalemIds = grouped.map((g) => g.kalemId);
  const kalemleri = await prisma.yardimKalemi.findMany({
    where: { id: { in: kalemIds } },
    select: { id: true, ad: true, kategori: true, birim: true },
  });

  const kalemMap = Object.fromEntries(kalemleri.map((k) => [k.id, k]));

  return grouped
    .filter((g) => kalemMap[g.kalemId])
    .map((g) => ({
      kalem: kalemMap[g.kalemId],
      bekleyenSayisi: g._count.id,
    }));
}

export async function changeIhtiyacDurum(
  caller: AuthPayload,
  ihtiyacId: string,
  input: ChangeIhtiyacDurumInput,
) {
  assertOrgMember(caller);

  const ihtiyac = await prisma.ihtiyac.findUnique({
    where: { id: ihtiyacId },
    include: { ihtiyacSahibi: { select: { organizationId: true } } },
  });
  if (!ihtiyac) throw new AppError(404, 'İhtiyaç kaydı bulunamadı');
  if (ihtiyac.ihtiyacSahibi.organizationId !== caller.organizationId) {
    throw new AppError(403, 'Bu kayda erişim yetkiniz yok');
  }

  // KARSILANDI: ihtiyacı karşıla + ona bağlı bir Yardım kaydı oluştur (Yardımlar sayfasında görünür)
  if (input.durum === 'KARSILANDI') {
    const [updatedIhtiyac] = await prisma.$transaction([
      prisma.ihtiyac.update({
        where: { id: ihtiyacId },
        data: { durum: input.durum },
        include: ihtiyacInclude,
      }),
      prisma.yardim.create({
        data: {
          ihtiyacSahibiId: ihtiyac.ihtiyacSahibiId,
          kalemId: ihtiyac.kalemId,
          miktar: ihtiyac.miktar,
          tarih: new Date(),
          ekleyenUserId: caller.sub,
          ihtiyacId,
        },
      }),
    ]);
    return updatedIhtiyac;
  }

  // BEKLEMEDE / KISMI (geri alma): bu ihtiyaca bağlı yardım kaydı varsa sil, tutarlılığı koru
  const [updatedIhtiyac] = await prisma.$transaction([
    prisma.ihtiyac.update({
      where: { id: ihtiyacId },
      data: { durum: input.durum },
      include: ihtiyacInclude,
    }),
    prisma.yardim.deleteMany({ where: { ihtiyacId } }),
  ]);
  return updatedIhtiyac;
}
