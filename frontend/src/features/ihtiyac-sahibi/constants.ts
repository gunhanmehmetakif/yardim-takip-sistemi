import type { IhtiyacDurum, KayitTuru, MedeniDurum, Cinsiyet, CalismaDurumu, KonutDurumu, Yakinlik, YardimKategori, YardimBirim, IhtiyacKayitDurum } from './services/ihtiyacSahibiService';

export const DURUM_LABELS: Record<IhtiyacDurum, string> = {
  ACIL: 'Acil',
  NORMAL: 'Normal',
  DUSUK: 'Düşük',
};

export const DURUM_COLORS: Record<IhtiyacDurum, string> = {
  ACIL: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  NORMAL: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  DUSUK: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

export const KAYIT_TURU_LABELS: Record<KayitTuru, string> = {
  BIREYSEL: 'Bireysel',
  AILE: 'Aile',
};

export const MEDENI_DURUM_LABELS: Record<MedeniDurum, string> = {
  EVLI: 'Evli',
  BEKAR: 'Bekar',
  DUL: 'Dul',
  BOSANMIS: 'Boşanmış',
};

export const CINSIYET_LABELS: Record<Cinsiyet, string> = {
  ERKEK: 'Erkek',
  KADIN: 'Kadın',
};

export const CALISMA_DURUMU_LABELS: Record<CalismaDurumu, string> = {
  CALISMIYOR: 'Çalışmıyor',
  CALISIYOR: 'Çalışıyor',
  EMEKLI: 'Emekli',
  OGRENCI: 'Öğrenci',
};

export const KONUT_DURUMU_LABELS: Record<KonutDurumu, string> = {
  KIRALIK: 'Kiralık',
  EV_SAHIBI: 'Ev Sahibi',
  AKRABA_YANI: 'Akraba Yanı',
  DIGER: 'Diğer',
};

export const YAKINLIK_LABELS: Record<Yakinlik, string> = {
  ES: 'Eş',
  COCUK: 'Çocuk',
  ANNE_BABA: 'Anne/Baba',
  DIGER: 'Diğer',
};

export const KATEGORI_LABELS: Record<YardimKategori, string> = {
  GIDA: 'Gıda',
  KIYAFET: 'Kıyafet',
  NAKIT: 'Nakit',
  BEYAZ_ESYA: 'Beyaz Eşya',
  MOBILYA: 'Mobilya',
  DIGER: 'Diğer',
};

export const BIRIM_LABELS: Record<YardimBirim, string> = {
  ADET: 'Adet',
  TL: 'TL',
  KG: 'Kg',
  PAKET: 'Paket',
};

export const IHTIYAC_KAYIT_DURUM_LABELS: Record<IhtiyacKayitDurum, string> = {
  BEKLEMEDE: 'Beklemede',
  KARSILANDI: 'Karşılandı',
  KISMI: 'Kısmen Karşılandı',
};

export const IHTIYAC_KAYIT_DURUM_COLORS: Record<IhtiyacKayitDurum, string> = {
  BEKLEMEDE: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  KARSILANDI: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  KISMI: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
};
