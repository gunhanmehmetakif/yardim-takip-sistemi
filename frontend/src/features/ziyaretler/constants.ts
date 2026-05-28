import type { ZiyaretDurum, ZiyaretSonuc, ZiyaretHedef } from './services/ziyaretService';

export const ZIYARET_DURUM_LABELS: Record<ZiyaretDurum, string> = {
  PLANLANAN: 'Planlanan',
  TAMAMLANAN: 'Tamamlanan',
  IPTAL: 'İptal',
};

export const ZIYARET_DURUM_COLORS: Record<ZiyaretDurum, string> = {
  PLANLANAN: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  TAMAMLANAN: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  IPTAL: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

export const ZIYARET_SONUC_LABELS: Record<ZiyaretSonuc, string> = {
  VERILDI: 'Verildi',
  KABUL: 'Kabul',
  RED: 'Reddedildi',
};

export const ZIYARET_SONUC_COLORS: Record<ZiyaretSonuc, string> = {
  VERILDI: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  KABUL: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  RED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

export const ZIYARET_HEDEF_LABELS: Record<ZiyaretHedef, string> = {
  ON_BASVURU: 'Ön Başvuru',
  IHTIYAC_SAHIBI: 'İhtiyaç',
};

export const ZIYARET_HEDEF_COLORS: Record<ZiyaretHedef, string> = {
  ON_BASVURU: 'border-l-4 border-blue-500 dark:border-blue-400',
  IHTIYAC_SAHIBI: 'border-l-4 border-emerald-500 dark:border-emerald-400',
};

export const ZIYARET_HEDEF_BADGE: Record<ZiyaretHedef, string> = {
  ON_BASVURU: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  IHTIYAC_SAHIBI: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
};
