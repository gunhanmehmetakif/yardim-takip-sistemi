import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import type { AuthPayload } from '../../middlewares/auth';
import type { ListYardimlarInput } from './schema';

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

const yardimInclude = {
  kalem: true,
  ekleyenUser: { select: { id: true, name: true, userCode: true } },
  ihtiyacSahibi: {
    select: { id: true, ad_soyad: true, il: true, ilce: true, mahalle_koy: true },
  },
} satisfies Prisma.YardimInclude;

export async function listYardimlar(caller: AuthPayload, input: ListYardimlarInput) {
  assertOrgMember(caller);
  const { page, limit, kalemId, startDate, endDate, il, ilce, mahalle_koy } = input;
  const skip = (page - 1) * limit;

  // endDate gün sonuna taşı
  const endOfDay = endDate ? new Date(new Date(endDate).setHours(23, 59, 59, 999)) : undefined;

  // Kullanıcı seçtiği konum filtreleri — yetki kapsamının üzerine biniyor,
  // kapsamı genişletemez (geoWhere baseline'ı koruyor).
  const ihtiyacSahibiWhere: Prisma.IhtiyacSahibiWhereInput = {
    ...ihtiyacSahibiGeoWhere(caller),
    ...(il ? { il } : {}),
    ...(ilce ? { ilce } : {}),
    ...(mahalle_koy ? { mahalle_koy } : {}),
  };

  const where: Prisma.YardimWhereInput = {
    ihtiyacSahibi: ihtiyacSahibiWhere,
    ...(kalemId ? { kalemId } : {}),
    ...(startDate || endOfDay
      ? {
          tarih: {
            ...(startDate ? { gte: startDate } : {}),
            ...(endOfDay ? { lte: endOfDay } : {}),
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.yardim.findMany({
      where,
      skip,
      take: limit,
      orderBy: { tarih: 'desc' },
      include: yardimInclude,
    }),
    prisma.yardim.count({ where }),
  ]);

  return { items, total, page, limit };
}
