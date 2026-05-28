import api from '../../../services/api';

export type OnBasvuruDurum = 'BEKLEMEDE' | 'KABUL' | 'RED';
export type Oncelik = 'ACIL' | 'NORMAL' | 'DUSUK';
export type KayitTuru = 'BIREYSEL' | 'AILE';
export type MedeniDurum = 'EVLI' | 'BEKAR' | 'DUL' | 'BOSANMIS';
export type Cinsiyet = 'ERKEK' | 'KADIN';
export type CalismaDurumu = 'CALISMIYOR' | 'CALISIYOR' | 'EMEKLI' | 'OGRENCI';
export type KonutDurumu = 'KIRALIK' | 'EV_SAHIBI' | 'AKRABA_YANI' | 'DIGER';

export interface OnBasvuru {
  id: string;
  organizationId: string;
  ad_soyad: string;
  telefon: string | null;
  il: string;
  ilce: string;
  mahalle_koy: string | null;
  adres: string | null;
  referans: string | null;
  oncelik: Oncelik;
  durum: OnBasvuruDurum;
  red_neden: string | null;
  ihtiyacSahibiId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OnBasvuruListItem {
  id: string;
  ad_soyad: string;
  telefon: string | null;
  il: string;
  ilce: string;
  mahalle_koy: string | null;
  referans: string | null;
  oncelik: Oncelik;
  durum: OnBasvuruDurum;
  createdAt: string;
}

export interface ListResponse {
  items: OnBasvuruListItem[];
  total: number;
  page: number;
  limit: number;
}

export interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  durum?: OnBasvuruDurum;
  il?: string;
  ilce?: string;
  mahalle_koy?: string;
}

export interface CreatePayload {
  ad_soyad: string;
  il: string;
  ilce: string;
  mahalle_koy: string;
  telefon?: string;
  adres?: string;
  referans?: string;
  oncelik?: Oncelik;
}

export interface KabulPayload {
  // Adım 1 — başvurudan geliyor
  ad_soyad: string;
  telefon?: string;
  il: string;
  ilce: string;
  mahalle_koy: string;
  adres?: string;
  referans?: string;
  // Adım 2 — kişisel
  kimlik_no: string;
  kayit_turu: KayitTuru;
  medeni_durum: MedeniDurum;
  cinsiyet?: Cinsiyet;
  dogum_tarihi?: string;
  // Adım 3 — ekonomik
  calisma_durumu?: CalismaDurumu;
  konut_durumu?: KonutDurumu;
  aylik_gelir?: number;
  // Adım 4 — ihtiyaçlar
  ihtiyaclar: Array<{ kalemId: string; miktar: number; tarih: string }>;
  oncelik: Oncelik;
}

export async function listOnBasvurular(params?: ListParams): Promise<ListResponse> {
  const { data } = await api.get('/on-basvuru', { params });
  return data;
}

export async function createOnBasvuru(payload: CreatePayload): Promise<OnBasvuru> {
  const { data } = await api.post('/on-basvuru', payload);
  return data.onBasvuru;
}

export async function getOnBasvuru(id: string): Promise<OnBasvuru> {
  const { data } = await api.get(`/on-basvuru/${id}`);
  return data.onBasvuru;
}

export async function reddetOnBasvuru(id: string, red_neden: string): Promise<OnBasvuru> {
  const { data } = await api.patch(`/on-basvuru/${id}/reddet`, { red_neden });
  return data.onBasvuru;
}

export async function kabulEtOnBasvuru(id: string, payload: KabulPayload): Promise<{ ihtiyacSahibi: { id: string }; onBasvuru: OnBasvuru }> {
  const { data } = await api.post(`/on-basvuru/${id}/kabul`, payload);
  return data;
}

export async function deleteOnBasvuru(id: string): Promise<void> {
  await api.delete(`/on-basvuru/${id}`);
}
