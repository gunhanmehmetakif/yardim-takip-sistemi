import api from '../../../services/api';
import type { OnBasvuru, KabulPayload, Oncelik } from '../../on-basvuru/services/onBasvuruService';
import type { YardimKategori, YardimBirim } from '../../ihtiyac-sahibi/services/ihtiyacSahibiService';

export type ZiyaretHedef = 'ON_BASVURU' | 'IHTIYAC_SAHIBI';
export type ZiyaretDurum = 'PLANLANAN' | 'TAMAMLANAN' | 'IPTAL';
export type ZiyaretSonuc = 'VERILDI' | 'KABUL' | 'RED';
export type IhtiyacKayitDurum = 'BEKLEMEDE' | 'KARSILANDI' | 'KISMI';

export interface DigerListedeKullanici {
  ziyaretId: string;
  userId: string;
  userName: string | null;
  userCode: string;
}

export interface ZiyaretKalemDetay {
  id: string;
  ihtiyacId: string;
  ihtiyac: {
    id: string;
    miktar: string;
    tarih: string;
    durum: IhtiyacKayitDurum;
    kalem: { id: string; ad: string; kategori: YardimKategori; birim: YardimBirim };
  };
}

export interface Ziyaret {
  id: string;
  organizationId: string;
  userId: string;
  user: { id: string; name: string | null; userCode: string };
  hedefTip: ZiyaretHedef;
  onBasvuruId: string | null;
  onBasvuru: {
    id: string; ad_soyad: string; telefon: string | null;
    il: string; ilce: string; mahalle_koy: string | null;
    adres: string | null; referans: string | null;
    oncelik: Oncelik; durum: 'BEKLEMEDE' | 'KABUL' | 'RED';
  } | null;
  ihtiyacSahibiId: string | null;
  ihtiyacSahibi: {
    id: string; ad_soyad: string; telefon: string | null;
    il: string; ilce: string; mahalle_koy: string | null;
    adres: string | null; oncelik: Oncelik;
  } | null;
  durum: ZiyaretDurum;
  sonuc: ZiyaretSonuc | null;
  tamamlananTarih: string | null;
  not: string | null;
  kalemler: ZiyaretKalemDetay[];
  createdAt: string;
  updatedAt: string;
}

export interface ListZiyaretResponse {
  items: Ziyaret[];
  total: number;
  page: number;
  limit: number;
}

export interface ListAktifParams {
  page?: number;
  limit?: number;
  hedefTip?: ZiyaretHedef;
  onlyMine?: boolean;
  il?: string;
  ilce?: string;
  mahalle_koy?: string;
}

export interface ListGecmisParams extends ListAktifParams {
  sonuc?: ZiyaretSonuc;
}

export interface SecilebilirOnBasvuru {
  id: string;
  ad_soyad: string;
  telefon: string | null;
  il: string;
  ilce: string;
  mahalle_koy: string | null;
  adres: string | null;
  referans: string | null;
  oncelik: Oncelik;
  createdAt: string;
  digerListelerde: DigerListedeKullanici[];
}

export interface SecilebilirIhtiyac {
  id: string;
  miktar: string;
  tarih: string;
  kalem: { id: string; ad: string; kategori: YardimKategori; birim: YardimBirim };
  digerListelerde: DigerListedeKullanici[];
}

export interface SecilebilirIhtiyacSahibi {
  id: string;
  ad_soyad: string;
  telefon: string | null;
  il: string;
  ilce: string;
  mahalle_koy: string | null;
  adres: string | null;
  oncelik: Oncelik;
  ihtiyaclar: SecilebilirIhtiyac[];
}

export async function listAktifZiyaretler(params?: ListAktifParams): Promise<ListZiyaretResponse> {
  const { data } = await api.get('/ziyaretler/aktif', { params });
  return data;
}

export async function listGecmisZiyaretler(params?: ListGecmisParams): Promise<ListZiyaretResponse> {
  const { data } = await api.get('/ziyaretler/gecmis', { params });
  return data;
}

export async function listSecilebilirOnBasvurular(params?: {
  page?: number; limit?: number; search?: string; il?: string; ilce?: string; mahalle_koy?: string;
}): Promise<{ items: SecilebilirOnBasvuru[]; total: number; page: number; limit: number }> {
  const { data } = await api.get('/ziyaretler/secilebilir/on-basvuru', { params });
  return data;
}

export async function listSecilebilirIhtiyaclar(params?: {
  page?: number; limit?: number; search?: string; kalemId?: string;
  il?: string; ilce?: string; mahalle_koy?: string;
}): Promise<{ items: SecilebilirIhtiyacSahibi[]; total: number; page: number; limit: number }> {
  const { data } = await api.get('/ziyaretler/secilebilir/ihtiyaclar', { params });
  return data;
}

export async function ekleOnBasvuruZiyaret(onBasvuruIds: string[]): Promise<{ eklenenSayi: number; atlananSayi: number }> {
  const { data } = await api.post('/ziyaretler/ekle/on-basvuru', { onBasvuruIds });
  return data;
}

export async function ekleIhtiyacZiyaret(ihtiyacSahibiId: string, ihtiyacIds: string[]): Promise<{ ziyaret: Ziyaret }> {
  const { data } = await api.post('/ziyaretler/ekle/ihtiyac', { ihtiyacSahibiId, ihtiyacIds });
  return data;
}

export async function iptalZiyaret(id: string): Promise<{ ziyaret: Ziyaret }> {
  const { data } = await api.patch(`/ziyaretler/${id}/iptal`);
  return data;
}

export async function kalemVerildi(id: string, kalemId: string): Promise<{ ziyaret: Ziyaret }> {
  const { data } = await api.patch(`/ziyaretler/${id}/kalem/${kalemId}/verildi`);
  return data;
}

export async function tumunuVerildi(id: string): Promise<{ ziyaret: Ziyaret }> {
  const { data } = await api.patch(`/ziyaretler/${id}/tumunu-verildi`);
  return data;
}

export async function reddetZiyaret(id: string, red_neden: string): Promise<{ ziyaret: Ziyaret }> {
  const { data } = await api.patch(`/ziyaretler/${id}/reddet`, { red_neden });
  return data;
}

export async function kabulZiyaret(
  id: string,
  payload: KabulPayload,
): Promise<{ ihtiyacSahibi: { id: string }; onBasvuru: OnBasvuru; ziyaret: Ziyaret }> {
  const { data } = await api.post(`/ziyaretler/${id}/kabul`, payload);
  return data;
}
