import api from '../../../services/api';
import type { YardimKategori, YardimBirim } from './ihtiyacSahibiService';

export interface YardimKalemi {
  id: string;
  organizationId: string;
  ad: string;
  kategori: YardimKategori;
  birim: YardimBirim;
  aktif: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateKalemPayload {
  ad: string;
  kategori: YardimKategori;
  birim: YardimBirim;
}

export async function listYardimKalemleri(): Promise<YardimKalemi[]> {
  const { data } = await api.get('/yardim-kalemleri');
  return data.kalemleri;
}

export async function createYardimKalemi(payload: CreateKalemPayload): Promise<YardimKalemi> {
  const { data } = await api.post('/yardim-kalemleri', payload);
  return data.kalem;
}

export async function updateYardimKalemi(id: string, payload: Partial<CreateKalemPayload>): Promise<YardimKalemi> {
  const { data } = await api.patch(`/yardim-kalemleri/${id}`, payload);
  return data.kalem;
}

export async function toggleYardimKalemi(id: string): Promise<YardimKalemi> {
  const { data } = await api.patch(`/yardim-kalemleri/${id}/toggle`);
  return data.kalem;
}
