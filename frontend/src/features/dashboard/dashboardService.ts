import api from '../../services/api';

export interface DashboardStats {
  onBasvuru: {
    beklemede: number;
    bugun: number;
    buHafta: number;
  };
  ihtiyacSahibi: {
    toplam: number;
    aktif: number;
    beklemede: number;
    bugun: number;
  };
  sonEklenenBasvurular: Array<{
    id: string;
    ad_soyad: string;
    il: string;
    ilce: string;
    durum: string;
    createdAt: string;
  }>;
  sonEklenenKayitlar: Array<{
    id: string;
    ad_soyad: string;
    il: string;
    ilce: string;
    durum: string;
    createdAt: string;
  }>;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const { data } = await api.get<DashboardStats>('/dashboard/stats');
  return data;
}
