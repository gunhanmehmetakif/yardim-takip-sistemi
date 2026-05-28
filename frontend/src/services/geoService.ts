import api from './api';

export interface YerlesimItem {
  ad: string;
  tur: 'mahalle' | 'koy';
  baglilik?: string;
}

export async function getYerlesimler(il: string, ilce: string): Promise<YerlesimItem[]> {
  const { data } = await api.get('/geo/yerlesimler', { params: { il, ilce } });
  return data.items;
}
