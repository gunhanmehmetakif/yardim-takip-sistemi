import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { geoWhere, assertGeoScope } from '../../utils/geoFilter';
import type { AuthPayload } from '../../middlewares/auth';
import type {
  CreateIhtiyacSahibiInput,
  UpdateIhtiyacSahibiInput,
  ChangeOncelikInput,
  ListIhtiyacSahipleriInput,
  CreateHaneBireyiInput,
  UpdateHaneBireyiInput,
  CreateIhtiyacInput,
  ChangeIhtiyacDurumInput,
  CreateYardimInput,
  CreateNotInput,
} from './schema';

const ekleyenUserSelect = { select: { id: true, name: true, userCode: true } };

const detailInclude = {
  createdBy: { select: { id: true, name: true, userCode: true } },
  haneBireyleri: { orderBy: { createdAt: 'asc' as const } },
  ihtiyaclar: {
    include: { kalem: true, ekleyenUser: ekleyenUserSelect },
    orderBy: { tarih: 'desc' as const },
  },
  yardimlar: {
    include: { kalem: true, ekleyenUser: ekleyenUserSelect },
    orderBy: { tarih: 'desc' as const },
  },
  notlar: {
    include: { user: ekleyenUserSelect },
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
  const { page, limit, search, oncelik, kayit_turu, il, ilce, mahalle_koy } = input;
  const skip = (page - 1) * limit;

  // Konum filtreleri geoWhere baseline'ının üzerine biner — kapsamı daraltır, genişletemez.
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
    ...(oncelik ? { oncelik } : {}),
    ...(kayit_turu ? { kayit_turu } : {}),
    ...(il ? { il } : {}),
    ...(ilce ? { ilce } : {}),
    ...(mahalle_koy ? { mahalle_koy } : {}),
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
        oncelik: true,
        il: true,
        ilce: true,
        mahalle_koy: true,
        createdAt: true,
      },
    }),
    prisma.ihtiyacSahibi.count({ where }),
  ]);

  return { items, total, page, limit };
}

export async function createIhtiyacSahibi(caller: AuthPayload, input: CreateIhtiyacSahibiInput) {
  assertOrgMember(caller);
  assertGeoScope(caller, { il: input.il, ilce: input.ilce });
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

export async function changeDurum(caller: AuthPayload, id: string, input: ChangeOncelikInput) {
  assertOrgMember(caller);
  await assertOwnership(id, caller);
  return prisma.ihtiyacSahibi.update({ where: { id }, data: { oncelik: input.oncelik } });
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

// İhtiyaçlar
export async function listIhtiyaclar(caller: AuthPayload, ihtiyacSahibiId: string) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  return prisma.ihtiyac.findMany({
    where: { ihtiyacSahibiId },
    include: { kalem: true, ekleyenUser: ekleyenUserSelect },
    orderBy: { tarih: 'desc' },
  });
}

export async function addIhtiyac(caller: AuthPayload, ihtiyacSahibiId: string, input: CreateIhtiyacInput) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  const kalem = await prisma.yardimKalemi.findUnique({ where: { id: input.kalemId } });
  if (!kalem || kalem.organizationId !== caller.organizationId) throw new AppError(404, 'Yardım kalemi bulunamadı');
  if (!kalem.aktif) throw new AppError(400, 'Bu yardım kalemi artık aktif değil');
  return prisma.ihtiyac.create({
    data: {
      ihtiyacSahibiId,
      kalemId: input.kalemId,
      miktar: input.miktar,
      tarih: input.tarih,
      ekleyenUserId: caller.sub,
    },
    include: { kalem: true, ekleyenUser: ekleyenUserSelect },
  });
}

export async function changeIhtiyacDurum(caller: AuthPayload, ihtiyacSahibiId: string, ihtiyacId: string, input: ChangeIhtiyacDurumInput) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  const ihtiyac = await prisma.ihtiyac.findUnique({ where: { id: ihtiyacId } });
  if (!ihtiyac || ihtiyac.ihtiyacSahibiId !== ihtiyacSahibiId) throw new AppError(404, 'İhtiyaç kaydı bulunamadı');

  // KARSILANDI: ihtiyacı karşıla + ona bağlı bir Yardım kaydı oluştur
  if (input.durum === 'KARSILANDI') {
    const [updatedIhtiyac] = await prisma.$transaction([
      prisma.ihtiyac.update({ where: { id: ihtiyacId }, data: { durum: input.durum } }),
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

  // BEKLEMEDE / KISMI (geri alma): bağlı yardım kaydını sil
  const [updatedIhtiyac] = await prisma.$transaction([
    prisma.ihtiyac.update({ where: { id: ihtiyacId }, data: { durum: input.durum } }),
    prisma.yardim.deleteMany({ where: { ihtiyacId } }),
  ]);
  return updatedIhtiyac;
}

export async function deleteIhtiyac(caller: AuthPayload, ihtiyacSahibiId: string, ihtiyacId: string) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  const ihtiyac = await prisma.ihtiyac.findUnique({ where: { id: ihtiyacId } });
  if (!ihtiyac || ihtiyac.ihtiyacSahibiId !== ihtiyacSahibiId) throw new AppError(404, 'İhtiyaç kaydı bulunamadı');
  await prisma.ihtiyac.delete({ where: { id: ihtiyacId } });
}

// Yardımlar
export async function listYardimlar(caller: AuthPayload, ihtiyacSahibiId: string) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  return prisma.yardim.findMany({
    where: { ihtiyacSahibiId },
    include: { kalem: true, ekleyenUser: ekleyenUserSelect },
    orderBy: { tarih: 'desc' },
  });
}

export async function addYardim(caller: AuthPayload, ihtiyacSahibiId: string, input: CreateYardimInput) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  const kalem = await prisma.yardimKalemi.findUnique({ where: { id: input.kalemId } });
  if (!kalem || kalem.organizationId !== caller.organizationId) throw new AppError(404, 'Yardım kalemi bulunamadı');
  if (!kalem.aktif) throw new AppError(400, 'Bu yardım kalemi artık aktif değil');

  // Aynı kalemden bekleyen en eski ihtiyaç varsa yardımı ona bağla ve karşılandı yap
  const eslesenIhtiyac = await prisma.ihtiyac.findFirst({
    where: { ihtiyacSahibiId, kalemId: input.kalemId, durum: 'BEKLEMEDE', yardim: { is: null } },
    orderBy: { tarih: 'asc' },
    select: { id: true },
  });

  if (eslesenIhtiyac) {
    const [yardim] = await prisma.$transaction([
      prisma.yardim.create({
        data: {
          ihtiyacSahibiId,
          kalemId: input.kalemId,
          miktar: input.miktar,
          tarih: input.tarih,
          ekleyenUserId: caller.sub,
          ihtiyacId: eslesenIhtiyac.id,
        },
        include: { kalem: true, ekleyenUser: ekleyenUserSelect },
      }),
      prisma.ihtiyac.update({ where: { id: eslesenIhtiyac.id }, data: { durum: 'KARSILANDI' } }),
    ]);
    return yardim;
  }

  return prisma.yardim.create({
    data: {
      ihtiyacSahibiId,
      kalemId: input.kalemId,
      miktar: input.miktar,
      tarih: input.tarih,
      ekleyenUserId: caller.sub,
    },
    include: { kalem: true, ekleyenUser: ekleyenUserSelect },
  });
}

export async function deleteYardim(caller: AuthPayload, ihtiyacSahibiId: string, yardimId: string) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  const yardim = await prisma.yardim.findUnique({ where: { id: yardimId } });
  if (!yardim || yardim.ihtiyacSahibiId !== ihtiyacSahibiId) throw new AppError(404, 'Yardım kaydı bulunamadı');

  // Bu yardım bir ihtiyacı karşılıyorsa, silinince o ihtiyaç tekrar beklemeye döner
  if (yardim.ihtiyacId) {
    await prisma.$transaction([
      prisma.ihtiyac.update({ where: { id: yardim.ihtiyacId }, data: { durum: 'BEKLEMEDE' } }),
      prisma.yardim.delete({ where: { id: yardimId } }),
    ]);
    return;
  }

  await prisma.yardim.delete({ where: { id: yardimId } });
}

// Notlar
export async function listNotlar(caller: AuthPayload, ihtiyacSahibiId: string) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  return prisma.ihtiyacNotu.findMany({
    where: { ihtiyacSahibiId },
    include: { user: ekleyenUserSelect },
    orderBy: { createdAt: 'desc' },
  });
}

export async function addNot(caller: AuthPayload, ihtiyacSahibiId: string, input: CreateNotInput) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  return prisma.ihtiyacNotu.create({
    data: { ihtiyacSahibiId, userId: caller.sub, icerik: input.icerik },
    include: { user: ekleyenUserSelect },
  });
}

export async function deleteNot(caller: AuthPayload, ihtiyacSahibiId: string, notId: string) {
  assertOrgMember(caller);
  await assertOwnership(ihtiyacSahibiId, caller);
  const not = await prisma.ihtiyacNotu.findUnique({ where: { id: notId } });
  if (!not || not.ihtiyacSahibiId !== ihtiyacSahibiId) throw new AppError(404, 'Not bulunamadı');
  await prisma.ihtiyacNotu.delete({ where: { id: notId } });
}
