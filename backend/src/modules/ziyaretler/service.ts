import { Prisma } from '@prisma/client';
import prisma from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { geoWhere, assertGeoScope } from '../../utils/geoFilter';
import type { AuthPayload } from '../../middlewares/auth';
import { kabulEtOnBasvuru, reddetOnBasvuru } from '../on-basvuru/service';
import type {
  ListAktifInput,
  ListGecmisInput,
  SecilebilirOnBasvuruInput,
  SecilebilirIhtiyaclarInput,
  EkleOnBasvuruInput,
  EkleIhtiyacInput,
  KabulEtInput,
  ReddetInput,
} from './schema';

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

function onBasvuruGeoWhere(caller: AuthPayload): Prisma.OnBasvuruWhereInput {
  const base: Prisma.OnBasvuruWhereInput = { organizationId: caller.organizationId! };
  if (caller.role === 'ORG_ADMIN') return base;
  if (caller.scope === 'CITY') return { ...base, il: caller.il };
  if (caller.scope === 'DISTRICT') return { ...base, il: caller.il, ilce: caller.ilce };
  return base;
}

const ziyaretInclude = {
  user: { select: { id: true, name: true, userCode: true } },
  onBasvuru: {
    select: {
      id: true, ad_soyad: true, telefon: true, il: true, ilce: true,
      mahalle_koy: true, adres: true, referans: true, oncelik: true, durum: true,
    },
  },
  ihtiyacSahibi: {
    select: {
      id: true, ad_soyad: true, telefon: true, il: true, ilce: true,
      mahalle_koy: true, adres: true, oncelik: true,
    },
  },
  kalemler: {
    include: {
      ihtiyac: {
        select: {
          id: true, miktar: true, tarih: true, durum: true,
          kalem: { select: { id: true, ad: true, kategori: true, birim: true } },
        },
      },
    },
  },
} satisfies Prisma.ZiyaretInclude;

// Ziyaret listesi kişiye özeldir: ORG_USER yalnız kendi listesini görür,
// ORG_ADMIN tüm gönüllülerin listelerini salt-okunur görür.
function ziyaretBaseWhere(caller: AuthPayload): Prisma.ZiyaretWhereInput {
  const base: Prisma.ZiyaretWhereInput = { organizationId: caller.organizationId! };
  if (caller.role === 'ORG_ADMIN') return base;
  return { ...base, userId: caller.sub };
}

// Yalnız liste sahibi (ORG_USER kendisi) modifikasyon yapabilir.
// ORG_ADMIN dahil kimse başkasının listesindeki ziyareti değiştiremez.
function assertOwnZiyaret(caller: AuthPayload, ziyaret: { userId: string }) {
  if (ziyaret.userId !== caller.sub) {
    throw new AppError(403, 'Yalnız kendi listenizdeki ziyaret üzerinde işlem yapabilirsiniz');
  }
}

export async function listAktif(caller: AuthPayload, input: ListAktifInput) {
  assertOrgMember(caller);
  const { page, limit, hedefTip, onlyMine, il, ilce, mahalle_koy } = input;
  const skip = (page - 1) * limit;

  const hasLocationFilter = !!(il || ilce || mahalle_koy);
  const onBasvuruLoc: Prisma.OnBasvuruWhereInput = {
    ...(il ? { il } : {}),
    ...(ilce ? { ilce } : {}),
    ...(mahalle_koy ? { mahalle_koy } : {}),
  };
  const ihtiyacSahibiLoc: Prisma.IhtiyacSahibiWhereInput = {
    ...(il ? { il } : {}),
    ...(ilce ? { ilce } : {}),
    ...(mahalle_koy ? { mahalle_koy } : {}),
  };

  const where: Prisma.ZiyaretWhereInput = {
    ...ziyaretBaseWhere(caller),
    durum: 'PLANLANAN',
    ...(hedefTip ? { hedefTip } : {}),
    ...(onlyMine ? { userId: caller.sub } : {}),
    ...(hasLocationFilter
      ? { OR: [{ onBasvuru: onBasvuruLoc }, { ihtiyacSahibi: ihtiyacSahibiLoc }] }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.ziyaret.findMany({
      where, skip, take: limit,
      orderBy: { createdAt: 'desc' },
      include: ziyaretInclude,
    }),
    prisma.ziyaret.count({ where }),
  ]);

  return { items, total, page, limit };
}

export async function listGecmis(caller: AuthPayload, input: ListGecmisInput) {
  assertOrgMember(caller);
  const { page, limit, hedefTip, sonuc, onlyMine, il, ilce, mahalle_koy } = input;
  const skip = (page - 1) * limit;

  const hasLocationFilter = !!(il || ilce || mahalle_koy);
  const onBasvuruLoc: Prisma.OnBasvuruWhereInput = {
    ...(il ? { il } : {}),
    ...(ilce ? { ilce } : {}),
    ...(mahalle_koy ? { mahalle_koy } : {}),
  };
  const ihtiyacSahibiLoc: Prisma.IhtiyacSahibiWhereInput = {
    ...(il ? { il } : {}),
    ...(ilce ? { ilce } : {}),
    ...(mahalle_koy ? { mahalle_koy } : {}),
  };

  const where: Prisma.ZiyaretWhereInput = {
    ...ziyaretBaseWhere(caller),
    durum: { in: ['TAMAMLANAN', 'IPTAL'] },
    ...(hedefTip ? { hedefTip } : {}),
    ...(sonuc ? { sonuc } : {}),
    ...(onlyMine ? { userId: caller.sub } : {}),
    ...(hasLocationFilter
      ? { OR: [{ onBasvuru: onBasvuruLoc }, { ihtiyacSahibi: ihtiyacSahibiLoc }] }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.ziyaret.findMany({
      where, skip, take: limit,
      orderBy: [{ tamamlananTarih: 'desc' }, { createdAt: 'desc' }],
      include: ziyaretInclude,
    }),
    prisma.ziyaret.count({ where }),
  ]);

  return { items, total, page, limit };
}

export async function secilebilirOnBasvurular(caller: AuthPayload, input: SecilebilirOnBasvuruInput) {
  assertOrgMember(caller);
  const { page, limit, search, il, ilce, mahalle_koy } = input;
  const skip = (page - 1) * limit;

  const where: Prisma.OnBasvuruWhereInput = {
    ...onBasvuruGeoWhere(caller),
    durum: 'BEKLEMEDE',
    ...(search ? { ad_soyad: { contains: search, mode: 'insensitive' } } : {}),
    ...(il ? { il } : {}),
    ...(ilce ? { ilce } : {}),
    ...(mahalle_koy ? { mahalle_koy } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.onBasvuru.findMany({
      where, skip, take: limit,
      orderBy: [{ oncelik: 'asc' }, { createdAt: 'desc' }],
      select: {
        id: true, ad_soyad: true, telefon: true, il: true, ilce: true,
        mahalle_koy: true, adres: true, referans: true, oncelik: true, createdAt: true,
      },
    }),
    prisma.onBasvuru.count({ where }),
  ]);

  // Her satır için "kimin listesinde" bilgisini tek sorguda çek
  const ids = items.map((i) => i.id);
  const digerZiyaretler = ids.length === 0 ? [] : await prisma.ziyaret.findMany({
    where: {
      organizationId: caller.organizationId!,
      durum: 'PLANLANAN',
      onBasvuruId: { in: ids },
    },
    select: {
      id: true, onBasvuruId: true,
      user: { select: { id: true, name: true, userCode: true } },
    },
  });

  const digerMap = new Map<string, Array<{ ziyaretId: string; userId: string; userName: string | null; userCode: string }>>();
  for (const z of digerZiyaretler) {
    if (!z.onBasvuruId) continue;
    const arr = digerMap.get(z.onBasvuruId) ?? [];
    arr.push({ ziyaretId: z.id, userId: z.user.id, userName: z.user.name, userCode: z.user.userCode });
    digerMap.set(z.onBasvuruId, arr);
  }

  return {
    items: items.map((it) => ({ ...it, digerListelerde: digerMap.get(it.id) ?? [] })),
    total, page, limit,
  };
}

export async function secilebilirIhtiyaclar(caller: AuthPayload, input: SecilebilirIhtiyaclarInput) {
  assertOrgMember(caller);
  const { page, limit, search, kalemId, il, ilce, mahalle_koy } = input;
  const skip = (page - 1) * limit;

  // Önce kapsam içindeki BEKLEMEDE ihtiyacı olan ihtiyaç sahiplerini bul (kişi bazlı sayfalama)
  const sahipWhere: Prisma.IhtiyacSahibiWhereInput = {
    ...ihtiyacSahibiGeoWhere(caller),
    ...(search ? { ad_soyad: { contains: search, mode: 'insensitive' } } : {}),
    ...(il ? { il } : {}),
    ...(ilce ? { ilce } : {}),
    ...(mahalle_koy ? { mahalle_koy } : {}),
    ihtiyaclar: {
      some: {
        durum: 'BEKLEMEDE',
        ...(kalemId ? { kalemId } : {}),
      },
    },
  };

  const [sahipler, total] = await Promise.all([
    prisma.ihtiyacSahibi.findMany({
      where: sahipWhere,
      skip, take: limit,
      orderBy: [{ oncelik: 'asc' }, { createdAt: 'desc' }],
      select: {
        id: true, ad_soyad: true, telefon: true, il: true, ilce: true,
        mahalle_koy: true, adres: true, oncelik: true,
        ihtiyaclar: {
          where: { durum: 'BEKLEMEDE' },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true, miktar: true, tarih: true,
            kalem: { select: { id: true, ad: true, kategori: true, birim: true } },
          },
        },
      },
    }),
    prisma.ihtiyacSahibi.count({ where: sahipWhere }),
  ]);

  // Her ihtiyaç için "kimin listesinde" — tek sorguda
  const allIhtiyacIds = sahipler.flatMap((s) => s.ihtiyaclar.map((i) => i.id));
  const digerKalemler = allIhtiyacIds.length === 0 ? [] : await prisma.ziyaretIhtiyac.findMany({
    where: {
      ihtiyacId: { in: allIhtiyacIds },
      ziyaret: { durum: 'PLANLANAN', organizationId: caller.organizationId! },
    },
    select: {
      ihtiyacId: true,
      ziyaret: {
        select: {
          id: true,
          user: { select: { id: true, name: true, userCode: true } },
        },
      },
    },
  });

  const digerMap = new Map<string, Array<{ ziyaretId: string; userId: string; userName: string | null; userCode: string }>>();
  for (const z of digerKalemler) {
    const arr = digerMap.get(z.ihtiyacId) ?? [];
    arr.push({ ziyaretId: z.ziyaret.id, userId: z.ziyaret.user.id, userName: z.ziyaret.user.name, userCode: z.ziyaret.user.userCode });
    digerMap.set(z.ihtiyacId, arr);
  }

  return {
    items: sahipler.map((s) => ({
      ...s,
      ihtiyaclar: s.ihtiyaclar.map((i) => ({ ...i, digerListelerde: digerMap.get(i.id) ?? [] })),
    })),
    total, page, limit,
  };
}

export async function ekleOnBasvuru(caller: AuthPayload, input: EkleOnBasvuruInput) {
  assertOrgMember(caller);

  const basvurular = await prisma.onBasvuru.findMany({
    where: { id: { in: input.onBasvuruIds }, organizationId: caller.organizationId! },
    select: { id: true, durum: true, il: true, ilce: true },
  });

  if (basvurular.length !== input.onBasvuruIds.length) {
    throw new AppError(404, 'Bazı ön başvurular bulunamadı veya yetkiniz yok');
  }

  for (const b of basvurular) {
    if (b.durum !== 'BEKLEMEDE') {
      throw new AppError(400, `Sadece bekleyen ön başvurular eklenebilir`);
    }
    assertGeoScope(caller, { il: b.il, ilce: b.ilce });
  }

  // Aynı kullanıcının aynı ön başvuruyu PLANLANAN olarak listesinde tutmasını engelle
  const mevcut = await prisma.ziyaret.findMany({
    where: {
      userId: caller.sub,
      durum: 'PLANLANAN',
      onBasvuruId: { in: input.onBasvuruIds },
    },
    select: { onBasvuruId: true },
  });
  const mevcutIds = new Set(mevcut.map((m) => m.onBasvuruId));
  const yeniBasvurular = basvurular.filter((b) => !mevcutIds.has(b.id));

  if (yeniBasvurular.length === 0) {
    return { eklenenSayi: 0, atlananSayi: input.onBasvuruIds.length };
  }

  await prisma.ziyaret.createMany({
    data: yeniBasvurular.map((b) => ({
      organizationId: caller.organizationId!,
      userId: caller.sub,
      hedefTip: 'ON_BASVURU' as const,
      onBasvuruId: b.id,
    })),
  });

  return { eklenenSayi: yeniBasvurular.length, atlananSayi: input.onBasvuruIds.length - yeniBasvurular.length };
}

export async function ekleIhtiyac(caller: AuthPayload, input: EkleIhtiyacInput) {
  assertOrgMember(caller);

  const sahip = await prisma.ihtiyacSahibi.findFirst({
    where: { id: input.ihtiyacSahibiId, organizationId: caller.organizationId! },
    select: { id: true, il: true, ilce: true },
  });
  if (!sahip) throw new AppError(404, 'İhtiyaç sahibi bulunamadı');
  assertGeoScope(caller, { il: sahip.il, ilce: sahip.ilce });

  const ihtiyaclar = await prisma.ihtiyac.findMany({
    where: {
      id: { in: input.ihtiyacIds },
      ihtiyacSahibiId: input.ihtiyacSahibiId,
      durum: 'BEKLEMEDE',
    },
    select: { id: true },
  });
  if (ihtiyaclar.length !== input.ihtiyacIds.length) {
    throw new AppError(400, 'Bazı ihtiyaçlar bulunamadı veya artık beklemede değil');
  }

  // Aynı kullanıcının bu ihtiyaç sahibine ait PLANLANAN ziyareti varsa kalemleri ona ekle
  const mevcutZiyaret = await prisma.ziyaret.findFirst({
    where: {
      userId: caller.sub,
      ihtiyacSahibiId: input.ihtiyacSahibiId,
      durum: 'PLANLANAN',
      hedefTip: 'IHTIYAC_SAHIBI',
    },
    include: { kalemler: { select: { ihtiyacId: true } } },
  });

  const ziyaret = await prisma.$transaction(async (tx) => {
    let z = mevcutZiyaret;
    if (!z) {
      const created = await tx.ziyaret.create({
        data: {
          organizationId: caller.organizationId!,
          userId: caller.sub,
          hedefTip: 'IHTIYAC_SAHIBI',
          ihtiyacSahibiId: input.ihtiyacSahibiId,
        },
        include: { kalemler: { select: { ihtiyacId: true } } },
      });
      z = created;
    }
    const mevcutKalemIds = new Set(z.kalemler.map((k) => k.ihtiyacId));
    const yeniKalemler = input.ihtiyacIds.filter((id) => !mevcutKalemIds.has(id));
    if (yeniKalemler.length > 0) {
      await tx.ziyaretIhtiyac.createMany({
        data: yeniKalemler.map((ihtiyacId) => ({ ziyaretId: z!.id, ihtiyacId })),
        skipDuplicates: true,
      });
    }
    return z;
  });

  return prisma.ziyaret.findUnique({ where: { id: ziyaret.id }, include: ziyaretInclude });
}

async function getZiyaretOrThrow(id: string, caller: AuthPayload) {
  const z = await prisma.ziyaret.findFirst({
    where: { id, organizationId: caller.organizationId! },
    include: ziyaretInclude,
  });
  if (!z) throw new AppError(404, 'Ziyaret bulunamadı');
  return z;
}

export async function iptal(caller: AuthPayload, id: string) {
  assertOrgMember(caller);
  const z = await getZiyaretOrThrow(id, caller);
  if (z.durum !== 'PLANLANAN') throw new AppError(400, 'Sadece planlanmış ziyaret iptal edilebilir');
  assertOwnZiyaret(caller, z);
  return prisma.ziyaret.update({
    where: { id },
    data: { durum: 'IPTAL', tamamlananTarih: new Date() },
    include: ziyaretInclude,
  });
}

export async function kalemVerildi(caller: AuthPayload, ziyaretId: string, kalemId: string) {
  assertOrgMember(caller);
  const z = await getZiyaretOrThrow(ziyaretId, caller);
  assertOwnZiyaret(caller, z);
  if (z.durum !== 'PLANLANAN') throw new AppError(400, 'Sadece planlanmış ziyaretin kalemleri verildi olarak işaretlenebilir');
  if (z.hedefTip !== 'IHTIYAC_SAHIBI') throw new AppError(400, 'Yalnızca ihtiyaç ziyaretinde kalem verildi işaretlenebilir');

  const kalem = z.kalemler.find((k) => k.id === kalemId);
  if (!kalem) throw new AppError(404, 'Ziyaret kalemi bulunamadı');
  if (kalem.ihtiyac.durum !== 'BEKLEMEDE') {
    throw new AppError(400, 'Bu kalem zaten karşılanmış');
  }

  // Tek transaction: Ihtiyac.durum=KARSILANDI + Yardim oluştur + ziyaret tamamlanma kontrolü
  await prisma.$transaction(async (tx) => {
    await tx.ihtiyac.update({
      where: { id: kalem.ihtiyacId },
      data: { durum: 'KARSILANDI' },
    });
    await tx.yardim.create({
      data: {
        ihtiyacSahibiId: z.ihtiyacSahibiId!,
        kalemId: kalem.ihtiyac.kalem.id,
        miktar: kalem.ihtiyac.miktar,
        tarih: new Date(),
        ekleyenUserId: caller.sub,
        ihtiyacId: kalem.ihtiyacId,
      },
    });

    // Tüm kalemler karşılandı mı?
    const kalanBekleyen = await tx.ziyaretIhtiyac.count({
      where: { ziyaretId, ihtiyac: { durum: 'BEKLEMEDE' } },
    });
    if (kalanBekleyen === 0) {
      await tx.ziyaret.update({
        where: { id: ziyaretId },
        data: { durum: 'TAMAMLANAN', sonuc: 'VERILDI', tamamlananTarih: new Date() },
      });
    }
  });

  return prisma.ziyaret.findUnique({ where: { id: ziyaretId }, include: ziyaretInclude });
}

export async function tumunuVerildi(caller: AuthPayload, ziyaretId: string) {
  assertOrgMember(caller);
  const z = await getZiyaretOrThrow(ziyaretId, caller);
  assertOwnZiyaret(caller, z);
  if (z.durum !== 'PLANLANAN') throw new AppError(400, 'Sadece planlanmış ziyaret tamamlanabilir');
  if (z.hedefTip !== 'IHTIYAC_SAHIBI') throw new AppError(400, 'Yalnızca ihtiyaç ziyareti tamamlanabilir');

  const bekleyenler = z.kalemler.filter((k) => k.ihtiyac.durum === 'BEKLEMEDE');

  await prisma.$transaction(async (tx) => {
    for (const k of bekleyenler) {
      await tx.ihtiyac.update({ where: { id: k.ihtiyacId }, data: { durum: 'KARSILANDI' } });
      await tx.yardim.create({
        data: {
          ihtiyacSahibiId: z.ihtiyacSahibiId!,
          kalemId: k.ihtiyac.kalem.id,
          miktar: k.ihtiyac.miktar,
          tarih: new Date(),
          ekleyenUserId: caller.sub,
          ihtiyacId: k.ihtiyacId,
        },
      });
    }
    await tx.ziyaret.update({
      where: { id: ziyaretId },
      data: { durum: 'TAMAMLANAN', sonuc: 'VERILDI', tamamlananTarih: new Date() },
    });
  });

  return prisma.ziyaret.findUnique({ where: { id: ziyaretId }, include: ziyaretInclude });
}

export async function reddet(caller: AuthPayload, ziyaretId: string, input: ReddetInput) {
  assertOrgMember(caller);
  const z = await getZiyaretOrThrow(ziyaretId, caller);
  assertOwnZiyaret(caller, z);
  if (z.durum !== 'PLANLANAN') throw new AppError(400, 'Sadece planlanmış ziyaret kapatılabilir');
  if (z.hedefTip !== 'ON_BASVURU' || !z.onBasvuruId) {
    throw new AppError(400, 'Yalnızca ön başvuru ziyareti reddedilebilir');
  }

  // Mevcut on-basvuru reddet servisini çağır
  await reddetOnBasvuru(caller, z.onBasvuruId, input);

  // Bu ziyareti ve aynı ön başvurudaki diğer kullanıcıların PLANLANAN ziyaretlerini kapat
  await prisma.$transaction([
    prisma.ziyaret.update({
      where: { id: ziyaretId },
      data: { durum: 'TAMAMLANAN', sonuc: 'RED', tamamlananTarih: new Date() },
    }),
    prisma.ziyaret.updateMany({
      where: {
        onBasvuruId: z.onBasvuruId,
        durum: 'PLANLANAN',
        id: { not: ziyaretId },
      },
      data: { durum: 'IPTAL', tamamlananTarih: new Date() },
    }),
  ]);

  return prisma.ziyaret.findUnique({ where: { id: ziyaretId }, include: ziyaretInclude });
}

export async function kabul(caller: AuthPayload, ziyaretId: string, input: KabulEtInput) {
  assertOrgMember(caller);
  const z = await getZiyaretOrThrow(ziyaretId, caller);
  assertOwnZiyaret(caller, z);
  if (z.durum !== 'PLANLANAN') throw new AppError(400, 'Sadece planlanmış ziyaret kapatılabilir');
  if (z.hedefTip !== 'ON_BASVURU' || !z.onBasvuruId) {
    throw new AppError(400, 'Yalnızca ön başvuru ziyareti kabul edilebilir');
  }

  const result = await kabulEtOnBasvuru(caller, z.onBasvuruId, input);

  await prisma.$transaction([
    prisma.ziyaret.update({
      where: { id: ziyaretId },
      data: { durum: 'TAMAMLANAN', sonuc: 'KABUL', tamamlananTarih: new Date() },
    }),
    prisma.ziyaret.updateMany({
      where: {
        onBasvuruId: z.onBasvuruId,
        durum: 'PLANLANAN',
        id: { not: ziyaretId },
      },
      data: { durum: 'IPTAL', tamamlananTarih: new Date() },
    }),
  ]);

  return { ...result, ziyaret: await prisma.ziyaret.findUnique({ where: { id: ziyaretId }, include: ziyaretInclude }) };
}
