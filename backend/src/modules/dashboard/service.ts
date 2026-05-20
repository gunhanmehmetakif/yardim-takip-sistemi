import prisma from '../../config/prisma';
import { geoWhere } from '../../utils/geoFilter';
import type { AuthPayload } from '../../middlewares/auth';

export async function getDashboardStats(caller: AuthPayload) {
  const geoFilter = geoWhere(caller);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 7);
  weekStart.setHours(0, 0, 0, 0);

  const [
    onBasvuruBeklemede,
    onBasvuruBugun,
    onBasvuruBuHafta,
    ihtiyacSahibiToplam,
    ihtiyacSahibiAktif,
    ihtiyacSahibiBeklemede,
    ihtiyacSahibiBugun,
    sonEklenenBasvurular,
    sonEklenenKayitlar,
  ] = await Promise.all([
    prisma.onBasvuru.count({ where: { ...geoFilter, durum: 'BEKLEMEDE' } }),
    prisma.onBasvuru.count({ where: { ...geoFilter, createdAt: { gte: todayStart } } }),
    prisma.onBasvuru.count({ where: { ...geoFilter, createdAt: { gte: weekStart } } }),
    prisma.ihtiyacSahibi.count({ where: geoFilter }),
    prisma.ihtiyacSahibi.count({ where: { ...geoFilter, durum: 'AKTIF' } }),
    prisma.ihtiyacSahibi.count({ where: { ...geoFilter, durum: 'BEKLEMEDE' } }),
    prisma.ihtiyacSahibi.count({ where: { ...geoFilter, createdAt: { gte: todayStart } } }),
    prisma.onBasvuru.findMany({
      where: { ...geoFilter, durum: 'BEKLEMEDE' },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, ad_soyad: true, il: true, ilce: true, durum: true, createdAt: true },
    }),
    prisma.ihtiyacSahibi.findMany({
      where: geoFilter,
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, ad_soyad: true, il: true, ilce: true, durum: true, createdAt: true },
    }),
  ]);

  return {
    onBasvuru: { beklemede: onBasvuruBeklemede, bugun: onBasvuruBugun, buHafta: onBasvuruBuHafta },
    ihtiyacSahibi: { toplam: ihtiyacSahibiToplam, aktif: ihtiyacSahibiAktif, beklemede: ihtiyacSahibiBeklemede, bugun: ihtiyacSahibiBugun },
    sonEklenenBasvurular,
    sonEklenenKayitlar,
  };
}
