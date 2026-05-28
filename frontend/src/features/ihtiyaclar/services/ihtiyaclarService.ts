import api from '../../../services/api';
import type { IhtiyacKayitDurum, YardimKategori, YardimBirim } from '../../ihtiyac-sahibi/services/ihtiyacSahibiService';

export type Oncelik = 'ACIL' | 'NORMAL' | 'DUSUK';

export interface IhtiyacListItem {
  id: string;
  ihtiyacSahibiId: string;
  ihtiyacSahibi: {
    id: string;
    ad_soyad: string;
    oncelik: Oncelik;
    il: string;
    ilce: string | null;
    mahalle_koy: string | null;
  };
  kalemId: string;
  kalem: {
    id: string;
    ad: string;
    kategori: YardimKategori;
    birim: YardimBirim;
  };
  miktar: string;
  tarih: string;
  durum: IhtiyacKayitDurum;
  ekleyenUser: { id: string; name: string | null; userCode: string };
  createdAt: string;
}

export interface KalemOzetItem {
  kalem: { id: string; ad: string; kategori: YardimKategori; birim: YardimBirim };
  bekleyenSayisi: number;
}

export interface ListIhtiyaclarParams {
  page?: number;
  limit?: number;
  kalemId?: string;
  oncelik?: Oncelik;
  durum?: IhtiyacKayitDurum;
  il?: string;
  ilce?: string;
  mahalle_koy?: string;
}

export interface IhtiyaclarListResponse {
  items: IhtiyacListItem[];
  total: number;
  page: number;
  limit: number;
}

export async function listIhtiyaclar(params?: ListIhtiyaclarParams): Promise<IhtiyaclarListResponse> {
  const { data } = await api.get('/ihtiyaclar', { params });
  return data;
}

export async function getKalemOzeti(): Promise<KalemOzetItem[]> {
  const { data } = await api.get('/ihtiyaclar/ozet');
  return data.ozet;
}

export async function changeIhtiyacDurum(
  ihtiyacId: string,
  durum: IhtiyacKayitDurum,
): Promise<IhtiyacListItem> {
  const { data } = await api.patch(`/ihtiyaclar/${ihtiyacId}/durum`, { durum });
  return data.ihtiyac;
}
