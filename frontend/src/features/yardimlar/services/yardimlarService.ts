import api from '../../../services/api';
import type { YardimKategori, YardimBirim } from '../../ihtiyac-sahibi/services/ihtiyacSahibiService';

export interface YardimListItem {
  id: string;
  ihtiyacSahibiId: string;
  ihtiyacSahibi: {
    id: string;
    ad_soyad: string;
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
  ekleyenUser: { id: string; name: string | null; userCode: string };
  createdAt: string;
}

export interface ListYardimlarParams {
  page?: number;
  limit?: number;
  kalemId?: string;
  startDate?: string;
  endDate?: string;
  il?: string;
  ilce?: string;
  mahalle_koy?: string;
}

export interface YardimlarListResponse {
  items: YardimListItem[];
  total: number;
  page: number;
  limit: number;
}

export async function listYardimlar(params?: ListYardimlarParams): Promise<YardimlarListResponse> {
  const { data } = await api.get('/yardimlar', { params });
  return data;
}
